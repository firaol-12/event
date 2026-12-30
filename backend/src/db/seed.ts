// Resets the database to the demo data. Run with `npm run db:seed`.
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { hashPassword, randomToken } from '../common/crypto.js';
import { bookings, eventMedia, events, organizers, reviews, tickets, users } from './schema.js';
import * as data from './seed-data.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');
if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
  throw new Error('Refusing to wipe a production database. Pass --force if you really mean it.');
}

const db = drizzle(url);

// Deterministic pseudo-random numbers, so every seed produces the same data
let state = 42;
const rand = () => ((state = (state * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const pick = <T>(list: T[]) => list[Math.floor(rand() * list.length)];

async function main() {
  const now = Date.now();
  await db.execute(
    sql`TRUNCATE tickets, bookings, payment_events, reviews, event_media, events, organizers, email_tokens, sessions, support_requests, users RESTART IDENTITY CASCADE`,
  );

  const demoHash = await hashPassword(data.DEMO_PASSWORD);
  const insertedDemo = await db
    .insert(users)
    .values(
      data.demoUsers.map((u) => ({
        name: u.name,
        email: u.email,
        role: u.role,
        avatarUrl: u.avatarUrl,
        passwordHash: demoHash,
        emailVerifiedAt: new Date(),
      })),
    )
    .returning();
  // Past buyers can't sign in: their password is a random secret nobody knows
  const crowdHash = await hashPassword(randomToken());
  const crowd = await db
    .insert(users)
    .values(
      data.crowdUsers.map((name) => ({
        name,
        email: `${name.toLowerCase().replace(/\s+/g, '.')}@crowd.eventsphere.dev`,
        passwordHash: crowdHash,
        emailVerifiedAt: new Date(),
      })),
    )
    .returning({ id: users.id });

  const ownerOf = new Map(
    data.demoUsers.flatMap((u, i) => (u.organizerId ? [[u.organizerId, insertedDemo[i].id] as const] : [])),
  );
  await db.insert(organizers).values(
    data.organizers.map((o) => ({
      id: o.id,
      ownerId: ownerOf.get(o.id) ?? null,
      name: o.name,
      handle: o.handle,
      status: o.status,
      avatarUrl: o.avatarUrl,
      coverUrl: o.coverUrl,
      bio: o.bio,
      city: o.city,
      followers: o.followers,
      verified: o.verified,
    })),
  );

  await db.insert(events).values(
    data.events.map((e) => ({
      id: e.id,
      organizerId: e.organizerId,
      title: e.title,
      description: e.description,
      category: e.category,
      startsAt: new Date(e.startsAt),
      endsAt: new Date(e.endsAt),
      venue: e.location.venue,
      city: e.location.city,
      address: e.location.address,
      lat: e.location.lat,
      lng: e.location.lng,
      minAge: e.minAge,
      requirements: e.requirements,
      price: e.price,
      currency: e.currency,
      capacity: e.capacity,
      seatsLeft: e.seatsLeft,
      status: e.status,
      coverUrl: e.coverUrl,
      aspect: e.aspect,
      tags: e.tags,
    })),
  );
  await db.insert(eventMedia).values(
    data.events.flatMap((e) =>
      e.media.map((m, position) => ({ id: m.id, eventId: e.id, type: m.type, url: m.url, hotspots: m.hotspots ?? null, position })),
    ),
  );
  await db.insert(reviews).values(data.reviews);

  // Sold seats (capacity - seatsLeft) become confirmed bookings from past buyers
  const bookingRows: (typeof bookings.$inferInsert)[] = [];
  const ticketRows: (typeof tickets.$inferInsert)[] = [];
  const week = 7 * 86_400_000;
  for (const e of data.events) {
    let sold = e.capacity - e.seatsLeft;
    const start = new Date(e.startsAt).getTime();
    const salesEnd = Math.min(start, now);
    const past = start < now;
    while (sold > 0) {
      const quantity = Math.min(sold, 1 + Math.floor(rand() * 4));
      sold -= quantity;
      // Recent weeks sell more, like a real launch curve
      const createdAt = new Date(salesEnd - Math.floor(rand() ** 1.6 * 8 * week));
      const id = crypto.randomUUID();
      bookingRows.push({
        id,
        eventId: e.id,
        userId: pick(crowd).id,
        quantity,
        status: 'confirmed',
        holdExpiresAt: new Date(createdAt.getTime() + 10 * 60_000),
        provider: e.price === 0 ? 'free' : e.currency === 'ETB' ? 'chapa' : 'stripe',
        amount: e.price * quantity,
        currency: e.currency,
        createdAt,
        confirmedAt: createdAt,
      });
      ticketRows.push({
        bookingId: id,
        qrToken: `ES-${randomToken(12)}`,
        checkedInAt: past && rand() < 0.9 ? new Date(start + Math.floor(rand() * 3_600_000)) : null,
      });
    }
  }
  for (let i = 0; i < bookingRows.length; i += 1000) {
    await db.insert(bookings).values(bookingRows.slice(i, i + 1000));
    await db.insert(tickets).values(ticketRows.slice(i, i + 1000));
  }

  console.log(
    `Seeded ${insertedDemo.length + crowd.length} users, ${data.organizers.length} organizers, ${data.events.length} events, ${bookingRows.length} bookings.`,
  );
  console.log(`Demo password for ${Object.values(data.DEMO_EMAILS).join(', ')}: ${data.DEMO_PASSWORD}`);
}

try {
  await main();
} finally {
  await db.$client.end();
}
