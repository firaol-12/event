import { BadRequestException } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { eq, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import Stripe from 'stripe';
import request from 'supertest';
import type { App } from 'supertest/types.js';

const TEST_DB = process.env.TEST_DATABASE_URL ?? 'postgres://eventsphere@127.0.0.1:5433/eventsphere_test';
Object.assign(process.env, {
  NODE_ENV: 'test',
  DATABASE_URL: TEST_DB,
  DEMO_LOGIN: 'true',
  FRONTEND_URL: 'http://localhost:3000',
  STRIPE_SECRET_KEY: 'sk_test_e2e',
  STRIPE_WEBHOOK_SECRET: 'whsec_e2e',
  BREVO_API_KEY: '',
});

const { AppModule } = await import('../src/app.module.js');
const { configureApp } = await import('../src/main.js');
const { loadEnv } = await import('../src/config/env.js');
const { TurnstileService } = await import('../src/auth/turnstile.service.js');
const { GoogleService } = await import('../src/auth/google.service.js');
const { BookingsService } = await import('../src/bookings/bookings.service.js');
const { MailService } = await import('../src/mail/mail.service.js');
const { seed } = await import('../src/db/seed-runner.js');
const schema = await import('../src/db/schema.js');

const db = drizzle(TEST_DB);
let app: NestExpressApplication;
let server: App;

// Google is faked: the "code" is a JSON profile, and the nonce must round-trip like the real one
const google = {
  enabled: true,
  authorizeUrl: (p: { state: string; nonce: string }) => `https://accounts.google.com/o/oauth2/v2/auth?state=${p.state}&nonce=${p.nonce}`,
  exchange: async (code: string, _verifier: string, nonce: string) => ({ ...JSON.parse(code), nonce }),
};

// Turnstile is Cloudflare's job; here "ok" passes and anything else fails
const turnstile = {
  verify: async (token: string) => {
    if (token !== 'ok') throw new BadRequestException({ message: 'failed', errorCode: 'TURNSTILE_FAILED' });
  },
};

beforeAll(async () => {
  await db.execute(sql`DROP SCHEMA IF EXISTS public CASCADE; DROP SCHEMA IF EXISTS drizzle CASCADE; CREATE SCHEMA public;`);
  await migrate(db, { migrationsFolder: './drizzle' });
  await seed(db, () => {});
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(TurnstileService)
    .useValue(turnstile)
    .overrideProvider(GoogleService)
    .useValue(google)
    .compile();
  app = moduleRef.createNestApplication<NestExpressApplication>({ rawBody: true, logger: false });
  configureApp(app, loadEnv());
  await app.init();
  server = app.getHttpServer();
}, 60_000);

afterAll(async () => {
  await app?.close();
  await db.$client.end();
});

/** Registers and verifies a new account, returning a cookie-carrying agent. */
async function newUser(type: 'customer' | 'organizer' = 'customer') {
  const email = `u${Math.random().toString(36).slice(2, 10)}@test.dev`;
  const reg = await request(server)
    .post('/auth/register')
    .send({ name: 'Test User', email, password: 'secret123', accountType: type, organizationName: 'Test Org', turnstileToken: 'ok' })
    .expect(201);
  const token = new URL(reg.body.devVerifyUrl).searchParams.get('token');
  const agent = request.agent(server);
  await agent.post('/auth/verify-email').send({ token }).expect(200);
  return { agent, email };
}

const demo = async (role: 'customer' | 'organizer' | 'admin') => {
  const agent = request.agent(server);
  await agent.post('/auth/demo-login').send({ role }).expect(200);
  return agent;
};

const seatsOf = async (id: string) => (await db.select().from(schema.events).where(eq(schema.events.id, id)))[0].seatsLeft;

describe('auth', () => {
  it('registers, blocks login until the email is verified, then signs in', async () => {
    const email = 'flow@test.dev';
    const body = { name: 'Flow', email, password: 'secret123', accountType: 'customer', turnstileToken: 'ok' };
    const reg = await request(server).post('/auth/register').send(body).expect(201);
    expect(reg.body.devVerifyUrl).toContain('/verify-email?token=');

    const login = { email, password: 'secret123', turnstileToken: 'ok' };
    const blocked = await request(server).post('/auth/login').send(login).expect(403);
    expect(blocked.body.errorCode).toBe('EMAIL_NOT_VERIFIED');

    const token = new URL(reg.body.devVerifyUrl).searchParams.get('token');
    await request(server).post('/auth/verify-email').send({ token }).expect(200);
    await request(server).post('/auth/verify-email').send({ token }).expect(404); // single use

    const agent = request.agent(server);
    const res = await agent.post('/auth/login').send(login).expect(200);
    expect(res.headers['set-cookie']?.[0]).toMatch(/es_session=.*HttpOnly.*SameSite=Lax/i);
    const me = await agent.get('/auth/me').expect(200);
    expect(me.body.user).toMatchObject({ email, role: 'customer', emailVerified: true });

    await agent.post('/auth/logout').expect(204);
    expect((await agent.get('/auth/me')).body.user).toBeNull();
  });

  it('answers the same for an existing email (no account discovery)', async () => {
    const body = { name: 'Xy', email: 'hanna@demo.elite-events.dev', password: 'secret123', accountType: 'customer', turnstileToken: 'ok' };
    const res = await request(server).post('/auth/register').send(body).expect(201);
    expect(res.body).toEqual({ email: 'hanna@demo.elite-events.dev' });
  });

  it('rejects a wrong password and a failed human check', async () => {
    await request(server).post('/auth/login').send({ email: 'hanna@demo.elite-events.dev', password: 'wrong-pass1', turnstileToken: 'ok' }).expect(401);
    await request(server).post('/auth/login').send({ email: 'hanna@demo.elite-events.dev', password: 'elite-events-demo1', turnstileToken: 'bad' }).expect(400);
  });

  it('resets a forgotten password once, signing out other sessions', async () => {
    const { agent: old, email } = await newUser();
    const unknown = await request(server).post('/auth/forgot-password').send({ email: 'nobody@test.dev', turnstileToken: 'ok' }).expect(200);
    expect(unknown.body).toEqual({});
    const sent = await request(server).post('/auth/forgot-password').send({ email, turnstileToken: 'ok' }).expect(200);
    const token = new URL(sent.body.devResetUrl).searchParams.get('token');
    await request(server).post('/auth/reset-password').send({ token, password: 'short' }).expect(400);
    const fresh = request.agent(server);
    await fresh.post('/auth/reset-password').send({ token, password: 'newpass123' }).expect(200);
    await request(server).post('/auth/reset-password').send({ token, password: 'other1234' }).expect(404); // single use
    expect((await old.get('/auth/me')).body.user).toBeNull();
    expect((await fresh.get('/auth/me')).body.user.email).toBe(email);
    await request(server).post('/auth/login').send({ email, password: 'newpass123', turnstileToken: 'ok' }).expect(200);
    // A reset token can't be used to verify an email, and the other way round
    await request(server).post('/auth/verify-email').send({ token }).expect(404);
  });
  it('blocks state-changing requests from other sites', async () => {
    const agent = await demo('customer');
    const res = await agent.post('/bookings').set('origin', 'https://evil.example').send({ eventId: 'devfest-addis', quantity: 1 }).expect(403);
    expect(res.body.errorCode).toBe('BAD_ORIGIN');
  });

  it('enforces roles', async () => {
    const customer = await demo('customer');
    await customer.get('/organizer/overview').expect(403);
    await customer.get('/admin/overview').expect(403);
    await request(server).get('/bookings').expect(401);
  });
});

describe('account settings', () => {
  it('renames, and changes the password only with the current one', async () => {
    const { agent, email } = await newUser();
    const named = await agent.patch('/account').send({ name: 'New Name' }).expect(200);
    expect(named.body).toMatchObject({ name: 'New Name', hasPassword: true });
    const bad = await agent.post('/account/password').send({ currentPassword: 'wrong1234', newPassword: 'fresh1234' }).expect(400);
    expect(bad.body.errorCode).toBe('BAD_PASSWORD');
    await agent.post('/account/password').send({ currentPassword: 'secret123', newPassword: 'fresh1234' }).expect(200);
    expect((await agent.get('/auth/me')).body.user.email).toBe(email); // this device stays signed in
    await request(server).post('/auth/login').send({ email, password: 'fresh1234', turnstileToken: 'ok' }).expect(200);
  });
  it('switches email only after the link in the new inbox is opened', async () => {
    const { agent, email } = await newUser();
    const target = `n${Math.random().toString(36).slice(2, 8)}@test.dev`;
    const req = await agent.post('/account/email').send({ newEmail: target, currentPassword: 'secret123' }).expect(200);
    expect((await agent.get('/auth/me')).body.user.email).toBe(email);
    const token = new URL(req.body.devConfirmUrl).searchParams.get('token');
    await request(server).post('/auth/verify-email').send({ token }).expect(404); // wrong purpose
    const fresh = request.agent(server);
    const done = await fresh.post('/account/email/confirm').send({ token }).expect(200);
    expect(done.body.email).toBe(target);
    expect((await agent.get('/auth/me')).body.user).toBeNull(); // other sessions signed out
    await request(server).post('/auth/login').send({ email: target, password: 'secret123', turnstileToken: 'ok' }).expect(200);
    // Taken addresses get no link
    const taken = await fresh.post('/account/email').send({ newEmail: 'hanna@demo.elite-events.dev', currentPassword: 'secret123' }).expect(200);
    expect(taken.body.devConfirmUrl).toBeUndefined();
  });
  it('deletes an account, refusing while it has upcoming tickets', async () => {
    const { agent, email } = await newUser();
    const hold = await agent.post('/bookings').send({ eventId: 'devfest-addis', quantity: 1 }).expect(201);
    await agent.post(`/bookings/${hold.body.id}/checkout`).send({}).expect(200);
    await agent.post('/account/delete').send({ confirm: 'DELETE', currentPassword: 'secret123' }).expect(409);
    await agent.post(`/bookings/${hold.body.id}/cancel`).expect(200);
    await agent.post('/account/delete').send({ confirm: 'nope', currentPassword: 'secret123' }).expect(400);
    await agent.post('/account/delete').send({ confirm: 'DELETE', currentPassword: 'secret123' }).expect(204);
    expect((await agent.get('/auth/me')).body.user).toBeNull();
    await request(server).post('/auth/login').send({ email, password: 'secret123', turnstileToken: 'ok' }).expect(401);
  });
});

describe('bookings', () => {
  it('never sells more seats than exist when buyers race for the last ones', async () => {
    await db.update(schema.events).set({ seatsLeft: 5 }).where(eq(schema.events.id, 'hawassa-lake-run'));
    const buyers = await Promise.all(Array.from({ length: 6 }, () => newUser()));
    const results = await Promise.all(buyers.map((b) => b.agent.post('/bookings').send({ eventId: 'hawassa-lake-run', quantity: 2 })));
    const ok = results.filter((r) => r.status === 201);
    expect(ok).toHaveLength(2);
    expect(results.filter((r) => r.status === 409).every((r) => r.body.errorCode === 'NOT_ENOUGH_SEATS')).toBe(true);
    expect(await seatsOf('hawassa-lake-run')).toBe(1);
  }, 30_000);

  it('releases seats when a hold expires and refuses to check it out', async () => {
    const { agent } = await newUser();
    const before = await seatsOf('ethio-groove-open-air');
    const hold = await agent.post('/bookings').send({ eventId: 'ethio-groove-open-air', quantity: 3 }).expect(201);
    expect(await seatsOf('ethio-groove-open-air')).toBe(before - 3);

    await db.update(schema.bookings).set({ holdExpiresAt: new Date(Date.now() - 1000) }).where(eq(schema.bookings.id, hold.body.id));
    expect(await app.get(BookingsService).expireHolds()).toBeGreaterThanOrEqual(1);
    expect(await seatsOf('ethio-groove-open-air')).toBe(before);

    const res = await agent.post(`/bookings/${hold.body.id}/checkout`).send({}).expect(409);
    expect(res.body.errorCode).toBe('HOLD_EXPIRED');
  });

  it('confirms free events at once and cancelling gives the seats back', async () => {
    const { agent } = await newUser();
    const before = await seatsOf('devfest-addis');
    const hold = await agent.post('/bookings').send({ eventId: 'devfest-addis', quantity: 2 }).expect(201);
    const checkout = await agent.post(`/bookings/${hold.body.id}/checkout`).send({}).expect(200);
    expect(checkout.body).toEqual({ status: 'confirmed' });
    const view = await agent.get(`/bookings/${hold.body.id}`).expect(200);
    expect(view.body.ticket.qrToken).toMatch(/^ES-/);

    await agent.post(`/bookings/${hold.body.id}/cancel`).expect(200);
    expect(await seatsOf('devfest-addis')).toBe(before);
  });

  it("hides other users' bookings", async () => {
    const a = await newUser();
    const b = await newUser();
    const hold = await a.agent.post('/bookings').send({ eventId: 'devfest-addis', quantity: 1 }).expect(201);
    await b.agent.get(`/bookings/${hold.body.id}`).expect(404);
    await b.agent.post(`/bookings/${hold.body.id}/cancel`).expect(404);
  });
});

describe('stripe webhook', () => {
  const stripe = new Stripe('sk_test_e2e');
  const sign = (payload: string) => stripe.webhooks.generateTestHeaderString({ payload, secret: 'whsec_e2e' });
  const paidEvent = (id: string, bookingId: string, amountTotal: number) =>
    JSON.stringify({
      id,
      object: 'event',
      type: 'checkout.session.completed',
      data: { object: { id: `cs_${id}`, object: 'checkout.session', payment_status: 'paid', amount_total: amountTotal, currency: 'etb', metadata: { bookingId }, payment_intent: `pi_${id}` } },
    });

  it('confirms only with a valid signature and the right amount, once', async () => {
    const { agent } = await newUser();
    const hold = await agent.post('/bookings').send({ eventId: 'addis-jazz-night', quantity: 2 }).expect(201);
    const id = hold.body.id as string;

    const bad = paidEvent('evt_bad', id, 130000);
    await request(server).post('/payments/stripe/webhook').set('stripe-signature', 't=1,v1=deadbeef').set('content-type', 'application/json').send(bad).expect(401);

    const wrong = paidEvent('evt_wrong', id, 100);
    await request(server).post('/payments/stripe/webhook').set('stripe-signature', sign(wrong)).set('content-type', 'application/json').send(wrong).expect(200);
    expect((await agent.get(`/bookings/${id}`)).body.status).toBe('held');

    const good = paidEvent('evt_good', id, 130000);
    for (let i = 0; i < 2; i++) {
      await request(server).post('/payments/stripe/webhook').set('stripe-signature', sign(good)).set('content-type', 'application/json').send(good).expect(200);
    }
    const view = (await agent.get(`/bookings/${id}`)).body;
    expect(view.status).toBe('confirmed');
    expect(view.provider).toBe('stripe');
    const ticketCount = await db.select().from(schema.tickets).where(eq(schema.tickets.bookingId, id));
    expect(ticketCount).toHaveLength(1);
  });

  it("return sync ignores a session that isn't this booking's", async () => {
    const { agent } = await newUser();
    const hold = await agent.post('/bookings').send({ eventId: 'addis-jazz-night', quantity: 1 }).expect(201);
    const res = await agent.post(`/bookings/${hold.body.id}/sync`).send({ sessionId: 'cs_someone_elses_session' }).expect(200);
    expect(res.body.status).toBe('held');
  });
});

describe('organizer portal', () => {
  it("can't check in tickets of another organizer's event", async () => {
    const [foreign] = await db
      .select({ qr: schema.tickets.qrToken })
      .from(schema.tickets)
      .innerJoin(schema.bookings, eq(schema.bookings.id, schema.tickets.bookingId))
      .where(eq(schema.bookings.eventId, 'devfest-addis'))
      .limit(1);
    const sound = await demo('organizer'); // Addis Sound Collective
    const res = await sound.post('/organizer/check-in').send({ qrToken: foreign.qr }).expect(200);
    expect(res.body).toEqual({ ok: false, message: 'Ticket not found' });
  });

  it('checks a ticket in once', async () => {
    const { agent } = await newUser();
    const hold = await agent.post('/bookings').send({ eventId: 'rooftop-dj-session', quantity: 1 }).expect(201);
    const [b] = await db.select().from(schema.bookings).where(eq(schema.bookings.id, hold.body.id));
    await db.update(schema.bookings).set({ status: 'confirmed' }).where(eq(schema.bookings.id, b.id));
    await db.insert(schema.tickets).values({ bookingId: b.id, qrToken: 'ES-e2e-checkin' });

    const sound = await demo('organizer');
    expect((await sound.post('/organizer/check-in').send({ qrToken: 'ES-e2e-checkin' })).body.ok).toBe(true);
    expect((await sound.post('/organizer/check-in').send({ qrToken: 'ES-e2e-checkin' })).body.message).toBe('Already checked in');
  });

  it('lets a pending organizer save drafts but only publish after admin approval', async () => {
    const { agent } = await newUser('organizer');
    const fields = {
      title: 'E2E Launch Party',
      description: 'A party to check that the organizer flow works from start to end.',
      category: 'nightlife',
      startsAt: '2030-05-01T18:00:00.000Z',
      endsAt: '2030-05-01T23:00:00.000Z',
      venue: 'Test Hall',
      city: 'Adama',
      minAge: '18',
      price: '250',
      currency: 'ETB',
      capacity: '80',
    };
    const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4380000000049454e44ae426082', 'hex');

    const send = (intent: string) => {
      let req = agent.post('/organizer/events').field('intent', intent);
      for (const [k, v] of Object.entries(fields)) req = req.field(k, v);
      return req;
    };
    const denied = await send('publish').expect(403);
    expect(denied.body.errorCode).toBe('ORGANIZER_NOT_APPROVED');

    const fake = await send('draft').attach('poster', Buffer.from('<svg></svg>'), 'x.png').expect(400);
    expect(fake.body.errorCode).toBe('BAD_FILE_TYPE');

    const draft = await send('draft').attach('poster', png, 'poster.png').expect(201);
    expect(draft.body.status).toBe('draft');
    expect((await request(server).get(`/events/${draft.body.id}`)).status).toBe(404);

    const me = (await agent.get('/auth/me')).body.user;
    const admin = await demo('admin');
    await admin.patch(`/admin/organizers/${me.organizerId}`).send({ status: 'approved' }).expect(200);

    await agent.post(`/organizer/events/${draft.body.id}/publish`).expect(200);
    const pub = await request(server).get(`/events/${draft.body.id}`).expect(200);
    expect(pub.body).toMatchObject({ title: 'E2E Launch Party', price: 250, seatsLeft: 80, status: 'published' });
    expect(pub.body.coverUrl).toMatch(/\/uploads\/[\w-]+\.png$/);

    // Edit: capacity can't go below seats taken, other fields change
    const { agent: buyer } = await newUser();
    const hold = await buyer.post('/bookings').send({ eventId: draft.body.id, quantity: 3 }).expect(201);
    await db.update(schema.bookings).set({ status: 'confirmed', confirmedAt: new Date(), paymentRef: `test_${hold.body.id}` }).where(eq(schema.bookings.id, hold.body.id));
    const edit = (over: Record<string, string>) => {
      let req = agent.patch(`/organizer/events/${draft.body.id}`);
      for (const [k, v] of Object.entries({ ...fields, ...over })) req = req.field(k, v);
      return req;
    };
    await edit({ capacity: '2' }).expect(400);
    await edit({ title: 'E2E Launch Party v2', capacity: '50' }).expect(200);
    expect((await request(server).get(`/events/${draft.body.id}`)).body).toMatchObject({ title: 'E2E Launch Party v2', capacity: 50, seatsLeft: 47 });

    // Another organizer can't touch it; cancelling refunds the buyer
    const sound = await demo('organizer');
    await sound.post(`/organizer/events/${draft.body.id}/cancel`).expect(404);
    const cancelled = await agent.post(`/organizer/events/${draft.body.id}/cancel`).expect(200);
    expect(cancelled.body).toMatchObject({ status: 'cancelled', cancelled: 1, refunded: 1 });
    expect((await buyer.get(`/bookings/${hold.body.id}`)).body.status).toBe('cancelled');
    expect((await db.select().from(schema.bookings).where(eq(schema.bookings.id, hold.body.id)))[0].refundStatus).toBe('refunded');
    await buyer.post('/bookings').send({ eventId: draft.body.id, quantity: 1 }).expect(404);
    await edit({}).expect(409);

    // Profile
    const prof = await agent.patch('/organizer/profile').field('name', 'Renamed Org').field('bio', 'We run parties.').field('city', 'Adama').attach('avatar', png, 'a.png').expect(200);
    expect(prof.body).toMatchObject({ name: 'Renamed Org', bio: 'We run parties.', city: 'Adama' });
    expect(prof.body.avatarUrl).toMatch(/\/uploads\//);
  });
});

describe('follow and message organizers', () => {
  it('follows once, unfollows, and delivers messages only to the owner', async () => {
    const { agent } = await newUser();
    const before = (await request(server).get('/organizers/org-sound/follow').expect(200)).body;
    expect(before.following).toBe(false);
    await request(server).put('/organizers/org-sound/follow').expect(401);
    await agent.put('/organizers/org-sound/follow').expect(200);
    const twice = (await agent.put('/organizers/org-sound/follow').expect(200)).body;
    expect(twice).toEqual({ following: true, followers: before.followers + 1 });
    expect((await agent.get('/organizers/org-sound/follow')).body.following).toBe(true);
    expect((await agent.delete('/organizers/org-sound/follow').expect(200)).body.followers).toBe(before.followers);

    await agent.post('/organizers/org-sound/messages').send({ body: 'hi' }).expect(400);
    await agent.post('/organizers/org-sound/messages').send({ body: 'Do you have wheelchair access?' }).expect(201);
    const sound = await demo('organizer'); // owns org-sound
    const inbox = (await sound.get('/organizer/messages').expect(200)).body;
    expect(inbox[0]).toMatchObject({ body: 'Do you have wheelchair access?', read: false });
    await sound.post(`/organizer/messages/${inbox[0].id}/read`).expect(204);
    expect((await sound.get('/organizer/messages')).body[0].read).toBe(true);
    const { agent: other } = await newUser('organizer');
    expect((await other.get('/organizer/messages').expect(200)).body).toEqual([]);
    await sound.put('/organizers/org-sound/follow').expect(400);
  });
});

describe('notifications', () => {
  it('tells the owner about messages and followers about new events, with a real unread count', async () => {
    const { agent: fan } = await newUser();
    const { agent: org } = await newUser('organizer');
    const me = (await org.get('/auth/me')).body.user;
    const admin = await demo('admin');
    await admin.patch(`/admin/organizers/${me.organizerId}`).send({ status: 'approved' }).expect(200);
    await fan.put(`/organizers/${me.organizerId}/follow`).expect(200);
    await fan.post(`/organizers/${me.organizerId}/messages`).send({ body: 'Is parking available?' }).expect(201);
    const orgList = (await org.get('/notifications').expect(200)).body;
    expect(orgList.unread).toBe(2);
    expect(orgList.items.map((n: { kind: string }) => n.kind).sort()).toEqual(['account', 'message']);

    let req = org.post('/organizer/events').field('intent', 'publish');
    const fields = { title: 'Fan Night', description: 'A night for the people who follow us on Elite Events.', category: 'music', startsAt: '2031-01-01T18:00:00.000Z', endsAt: '2031-01-01T22:00:00.000Z', venue: 'Hall', city: 'Adama', minAge: '0', price: '0', currency: 'ETB', capacity: '50' };
    for (const [k, v] of Object.entries(fields)) req = req.field(k, v);
    const ev = await req.expect(201);
    const fanList = (await fan.get('/notifications')).body;
    expect(fanList.items[0]).toMatchObject({ kind: 'event', link: `/events/${ev.body.id}`, read: false });
    await fan.post(`/notifications/${fanList.items[0].id}/read`).expect(204);
    expect((await fan.get('/notifications')).body.unread).toBe(0);
    await org.post('/notifications/read').expect(204);
    expect((await org.get('/notifications')).body.unread).toBe(0);
    await request(server).get('/notifications').expect(401);
  });
});

describe('ticket email', () => {
  it('attaches a QR code of the same ticket code the tickets page shows', async () => {
    const mail = app.get(MailService);
    const spy = vi.spyOn(mail, 'bookingConfirmed');
    const { agent } = await newUser();
    const hold = await agent.post('/bookings').send({ eventId: 'devfest-addis', quantity: 1 }).expect(201);
    await agent.post(`/bookings/${hold.body.id}/checkout`).send({}).expect(200);
    await vi.waitFor(() => expect(spy).toHaveBeenCalled());
    const view = (await agent.get(`/bookings/${hold.body.id}`)).body;
    const sent = spy.mock.calls.at(-1)![1];
    expect(sent.qrToken).toBe(view.ticket.qrToken);
    expect(sent.qrPng.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    spy.mockRestore();
  });
});

describe('event reminders', () => {
  it('reminds ticket holders once, about 24 hours before', async () => {
    const { agent } = await newUser();
    const me = (await agent.get('/auth/me')).body.user;
    const [src] = await db.select().from(schema.events).where(eq(schema.events.id, 'devfest-addis'));
    const soon = { ...src, id: 'e2e-soon', title: 'Soon Show', startsAt: new Date(Date.now() + 12 * 3_600_000), endsAt: new Date(Date.now() + 15 * 3_600_000), status: 'published' as const };
    const later = { ...soon, id: 'e2e-later', title: 'Later Show', startsAt: new Date(Date.now() + 72 * 3_600_000), endsAt: new Date(Date.now() + 75 * 3_600_000) };
    await db.insert(schema.events).values([soon, later]);
    for (const eventId of [soon.id, later.id]) {
      await db.insert(schema.bookings).values({ eventId, userId: me.id, quantity: 1, status: 'confirmed', holdExpiresAt: new Date(), provider: 'free', amount: 0, currency: 'ETB', confirmedAt: new Date() });
    }
    const bookings = app.get(BookingsService);
    expect(await bookings.sendReminders()).toBeGreaterThanOrEqual(1);
    await bookings.sendReminders();
    const mine = (await agent.get('/notifications')).body.items.filter((n: { kind: string }) => n.kind === 'reminder');
    expect(mine).toHaveLength(1);
    expect(mine[0].title).toContain('Soon Show');
  });
});

describe('admin', () => {
  it('finds users, suspends and restores them, and never edits itself', async () => {
    const { agent, email } = await newUser();
    const admin = await demo('admin');
    await agent.get('/admin/users').expect(403);
    const found = (await admin.get('/admin/users').query({ q: email.slice(0, 8) }).expect(200)).body;
    expect(found.total).toBe(1);
    const id = found.users[0].id;
    await admin.patch(`/admin/users/${id}`).send({ suspended: true }).expect(200);
    expect((await agent.get('/auth/me')).body.user).toBeNull();
    const blocked = await request(server).post('/auth/login').send({ email, password: 'secret123', turnstileToken: 'ok' }).expect(403);
    expect(blocked.body.errorCode).toBe('ACCOUNT_SUSPENDED');
    const back = (await admin.patch(`/admin/users/${id}`).send({ suspended: false, admin: true }).expect(200)).body;
    expect(back).toMatchObject({ suspended: false, role: 'admin' });
    expect((await admin.patch(`/admin/users/${id}`).send({ admin: false }).expect(200)).body.role).toBe('customer');
    await request(server).post('/auth/login').send({ email, password: 'secret123', turnstileToken: 'ok' }).expect(200);
    const me = (await admin.get('/auth/me')).body.user;
    await admin.patch(`/admin/users/${me.id}`).send({ suspended: true }).expect(400);
    // A % in the search is matched literally
    expect((await admin.get('/admin/users').query({ q: '%' }).expect(200)).body.total).toBe(0);
  });
  it('lists support requests and marks them resolved', async () => {
    const { agent } = await newUser();
    const reply = (await agent.post('/assistant').send({ message: 'my card was charged twice, please help' }).expect(200)).body;
    expect(reply.kind).toBe('support');
    const admin = await demo('admin');
    const open = (await admin.get('/admin/support').expect(200)).body;
    const mine = open.find((r: { id: string }) => r.id === reply.ticketId);
    expect(mine).toMatchObject({ resolved: false, user: { name: 'Test User' } });
    await admin.patch(`/admin/support/${reply.ticketId}`).send({ resolved: true }).expect(200);
    expect((await admin.get('/admin/support')).body.some((r: { id: string }) => r.id === reply.ticketId)).toBe(false);
    expect((await admin.get('/admin/support').query({ status: 'resolved' })).body.some((r: { id: string }) => r.id === reply.ticketId)).toBe(true);
  });
});

describe('newsletter', () => {
  it('subscribes only after the emailed link is opened, and unsubscribes with one click', async () => {
    const email = `News${Math.random().toString(36).slice(2, 8)}@Test.dev`;
    const first = (await request(server).post('/newsletter/subscribe').send({ email }).expect(200)).body;
    const token = new URL(first.devConfirmUrl).searchParams.get('confirm');
    const row = async () => (await db.select().from(schema.newsletterSubscribers).where(eq(schema.newsletterSubscribers.email, email.toLowerCase())))[0];
    expect((await row()).status).toBe('pending');
    // Asking again within 10 minutes sends nothing new
    expect((await request(server).post('/newsletter/subscribe').send({ email }).expect(200)).body).toEqual({});
    await request(server).post('/newsletter/subscribe').send({ email: 'not-an-email' }).expect(400);
    await request(server).post('/newsletter/confirm').send({ token: 'x'.repeat(43) }).expect(404);
    expect((await request(server).post('/newsletter/confirm').send({ token }).expect(200)).body.email).toBe(email.toLowerCase());
    await request(server).post('/newsletter/confirm').send({ token }).expect(404); // single use
    expect((await row()).status).toBe('confirmed');
    // A confirmed address gets the same answer as a new one
    expect((await request(server).post('/newsletter/subscribe').send({ email }).expect(200)).body).toEqual({});
    // The welcome email carries the unsubscribe link; take it from the mail log via a spy
    const mail = app.get(MailService);
    const spy = vi.spyOn(mail, 'newsletterWelcome');
    const second = `n2${Math.random().toString(36).slice(2, 8)}@test.dev`;
    const t2 = new URL((await request(server).post('/newsletter/subscribe').send({ email: second })).body.devConfirmUrl).searchParams.get('confirm');
    await request(server).post('/newsletter/confirm').send({ token: t2 }).expect(200);
    const unsub = new URL(spy.mock.calls[0][1].unsubscribe).searchParams.get('unsubscribe');
    await request(server).post('/newsletter/unsubscribe').send({ token: unsub }).expect(200);
    await request(server).post('/newsletter/unsubscribe').send({ token: unsub }).expect(200); // idempotent
    const [r2] = await db.select().from(schema.newsletterSubscribers).where(eq(schema.newsletterSubscribers.email, second));
    expect(r2.status).toBe('unsubscribed');
    spy.mockRestore();
  });
});

describe('assistant', () => {
  it('finds events and never cancels without the user confirming', async () => {
    const found = await request(server).post('/assistant').send({ message: 'free tech events in Addis' }).expect(200);
    expect(found.body.kind).toBe('events');
    expect(found.body.events.every((e: { price: number }) => e.price === 0)).toBe(true);

    const signedOut = await request(server).post('/assistant').send({ message: 'cancel my booking' }).expect(200);
    expect(signedOut.body.kind).toBe('text');
  });
});

describe('google sign-in', () => {
  /** Runs the redirect dance and returns the agent plus where it was sent at the end. */
  async function viaGoogle(profile: object, start = '/auth/google?next=/events') {
    const agent = request.agent(server);
    const begin = await agent.get(start).expect(302);
    const state = new URL(begin.headers.location).searchParams.get('state');
    const done = await agent.get('/auth/google/callback').query({ code: JSON.stringify(profile), state }).expect(302);
    return { agent, location: done.headers.location as string };
  }
  const profile = (email: string, extra: object = {}) => ({ sub: `g-${email}`, email, emailVerified: true, name: 'Gee Person', ...extra });

  it('creates a verified account and signs in', async () => {
    const { agent, location } = await viaGoogle(profile('new.google@test.dev'));
    expect(location).toBe('http://localhost:3000/events');
    const me = (await agent.get('/auth/me')).body.user;
    expect(me).toMatchObject({ email: 'new.google@test.dev', role: 'customer', emailVerified: true });
  });

  it('rejects a callback whose state does not match this browser', async () => {
    const agent = request.agent(server);
    await agent.get('/auth/google').expect(302);
    const res = await agent.get('/auth/google/callback').query({ code: JSON.stringify(profile('x@test.dev')), state: 'forged' }).expect(302);
    expect(res.headers.location).toContain('/login?error=google_state');
    expect((await agent.get('/auth/me')).body.user).toBeNull();
  });

  it('ignores unsafe redirect targets', async () => {
    const { location } = await viaGoogle(profile('next.check@test.dev'), '/auth/google?next=//evil.example');
    expect(location).toBe('http://localhost:3000/tickets');
  });

  it('drops the password of an unverified account with the same email before linking it', async () => {
    const email = 'taken.first@test.dev';
    await request(server).post('/auth/register').send({ name: 'Squatter', email, password: 'attacker1pw', accountType: 'customer', turnstileToken: 'ok' }).expect(201);
    await viaGoogle(profile(email));
    await request(server).post('/auth/login').send({ email, password: 'attacker1pw', turnstileToken: 'ok' }).expect(401);
  });

  it('creates a pending organizer when signing up as one', async () => {
    const { agent, location } = await viaGoogle(profile('org.google@test.dev'), '/auth/google?type=organizer&org=Google%20Org');
    expect(location).toBe('http://localhost:3000/dashboard');
    expect((await agent.get('/auth/me')).body.user).toMatchObject({ role: 'organizer', organizerStatus: 'pending' });
  });

  it('refuses Google accounts whose email is not verified', async () => {
    const { location } = await viaGoogle(profile('unverified.g@test.dev', { emailVerified: false }));
    expect(location).toContain('error=google_unverified');
  });
});
