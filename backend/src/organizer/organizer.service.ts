import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import {
  CITY_COORDS,
  eventFormSchema,
  organizerProfileSchema,
  type CheckInResult,
  type City,
  type OrganizerEventDetail,
  type OrganizerEventRow,
  type OrganizerOverview,
  type RecentTicket,
} from '@eventsphere/shared';
import type { Database } from '../db/database.js';
import { bookings, eventMedia, events, organizers, tickets } from '../db/schema.js';
import { shortId } from '../common/crypto.js';
import type { AuthUser } from '../common/auth.decorators.js';
import { DEFAULT_COVER } from '../db/seed-data.js';
import { toOrganizer } from '../events/event.mapper.js';
import { BookingsService } from '../bookings/bookings.service.js';
import { UploadsService } from './uploads.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';

type UploadedImage = { buffer: Buffer; size: number };

/**
 * The organizer portal. Every query is scoped to the organizer owned by the signed-in user,
 * so one organizer can never read or change another's events or tickets.
 */
@Injectable()
export class OrganizerService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly uploads: UploadsService,
    private readonly bookings: BookingsService,
    private readonly notifications: NotificationsService,
  ) {}

  private async mine(user: AuthUser) {
    const [org] = await this.db.select().from(organizers).where(eq(organizers.ownerId, user.id));
    if (!org) throw new ForbiddenException({ message: 'No organizer profile for this account', errorCode: 'NO_ORGANIZER' });
    return org;
  }

  async overview(user: AuthUser): Promise<OrganizerOverview> {
    const org = await this.mine(user);
    const mineFilter = sql`e.organizer_id = ${org.id}`;

    const [totals] = (
      await this.db.execute<{ sold: number; upcoming: number; checked_in_today: number }>(sql`
        SELECT
          (SELECT coalesce(sum(b.quantity), 0)::int FROM bookings b JOIN events e ON e.id = b.event_id WHERE ${mineFilter} AND b.status = 'confirmed') AS sold,
          (SELECT count(*)::int FROM events e WHERE ${mineFilter} AND e.status = 'published' AND e.starts_at > now()) AS upcoming,
          (SELECT count(*)::int FROM tickets t JOIN bookings b ON b.id = t.booking_id JOIN events e ON e.id = b.event_id
             WHERE ${mineFilter} AND t.checked_in_at >= date_trunc('day', now())) AS checked_in_today
      `)
    ).rows;

    const revenue = (
      await this.db.execute<{ currency: string; amount: number }>(sql`
        SELECT b.currency, sum(b.amount)::int AS amount FROM bookings b JOIN events e ON e.id = b.event_id
        WHERE ${mineFilter} AND b.status = 'confirmed' GROUP BY b.currency ORDER BY amount DESC
      `)
    ).rows;

    const weekly = (
      await this.db.execute<{ week_start: Date; tickets: number }>(sql`
        WITH weeks AS (
          SELECT generate_series(date_trunc('week', now()) - interval '7 weeks', date_trunc('week', now()), interval '1 week') AS week_start
        )
        SELECT w.week_start, coalesce(sum(b.quantity), 0)::int AS tickets
        FROM weeks w
        LEFT JOIN bookings b ON b.status = 'confirmed' AND date_trunc('week', b.created_at) = w.week_start
          AND b.event_id IN (SELECT id FROM events e WHERE ${mineFilter})
        GROUP BY w.week_start ORDER BY w.week_start
      `)
    ).rows;

    const recent = await this.db
      .select({ id: bookings.id, eventTitle: events.title, quantity: bookings.quantity, checkedInAt: tickets.checkedInAt, createdAt: bookings.createdAt })
      .from(bookings)
      .innerJoin(events, eq(events.id, bookings.eventId))
      .leftJoin(tickets, eq(tickets.bookingId, bookings.id))
      .where(and(eq(events.organizerId, org.id), eq(bookings.status, 'confirmed')))
      .orderBy(desc(bookings.createdAt))
      .limit(5);

    return {
      organizer: toOrganizer(org),
      stats: { ticketsSold: totals.sold, revenue, upcomingEvents: totals.upcoming, checkedInToday: totals.checked_in_today },
      weekly: weekly.map((w) => ({ weekStart: new Date(w.week_start).toISOString(), tickets: w.tickets })),
      recentBookings: recent.map((r) => ({
        id: r.id,
        eventTitle: r.eventTitle,
        quantity: r.quantity,
        checkedIn: !!r.checkedInAt,
        createdAt: r.createdAt.toISOString(),
      })),
      events: await this.eventRows(org.id),
    };
  }

  private async eventRows(organizerId: string): Promise<OrganizerEventRow[]> {
    const sold = sql<number>`(SELECT coalesce(sum(b.quantity), 0)::int FROM bookings b WHERE b.event_id = "events"."id" AND b.status = 'confirmed')`;
    const rows = await this.db
      .select({
        id: events.id,
        title: events.title,
        startsAt: events.startsAt,
        city: events.city,
        price: events.price,
        currency: events.currency,
        capacity: events.capacity,
        seatsLeft: events.seatsLeft,
        status: events.status,
        coverUrl: events.coverUrl,
        sold,
      })
      .from(events)
      .where(eq(events.organizerId, organizerId))
      .orderBy(desc(events.startsAt));
    return rows.map((r) => ({ ...r, startsAt: r.startsAt.toISOString() }));
  }

  /** Creates an event from the multipart form. Only approved organizers can publish. */
  async createEvent(
    user: AuthUser,
    body: Record<string, unknown>,
    files: { poster?: UploadedImage[] },
  ) {
    const org = await this.mine(user);
    const publish = body.intent === 'publish';
    if (publish && org.status !== 'approved') {
      throw new ForbiddenException({ message: 'Your organizer account is waiting for approval. Save a draft for now.', errorCode: 'ORGANIZER_NOT_APPROVED' });
    }

    const { f, startsAt, endsAt } = this.parseForm(body);
    // Validate and store files before touching the database
    const coverUrl = files.poster?.[0] ? await this.uploads.saveImage(files.poster[0], 'poster') : DEFAULT_COVER;

    const slug = f.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'event';
    const id = `${slug}-${shortId(5)}`;
    const [lat, lng] = CITY_COORDS[f.city as City] ?? CITY_COORDS['Addis Ababa'];

    await this.db.transaction(async (tx) => {
      await tx.insert(events).values({
        id,
        organizerId: org.id,
        title: f.title,
        description: f.description,
        category: f.category,
        startsAt,
        endsAt,
        venue: f.venue,
        city: f.city,
        address: `${f.venue}, ${f.city}`,
        lat,
        lng,
        minAge: f.minAge,
        requirements: (f.requirements ?? '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10),
        price: Math.round(f.price),
        currency: f.currency,
        capacity: f.capacity,
        seatsLeft: f.capacity,
        status: publish ? 'published' : 'draft',
        coverUrl,
        aspect: 1.3,
        tags: [f.category],
      });
      await tx.insert(eventMedia).values({ id: `${id}-cover`, eventId: id, type: 'image', url: coverUrl, position: 0 });
    });
    if (publish) await this.announce(org, id, f.title);
    return { id, status: publish ? 'published' : 'draft' };
  }

  /** Validates the multipart event fields (all strings) with the shared form schema. */
  private parseForm(body: Record<string, unknown>) {
    const num = (k: string) => (body[k] === undefined || body[k] === '' ? NaN : Number(body[k]));
    const parsed = eventFormSchema.safeParse({
      ...body,
      minAge: num('minAge'),
      price: num('price'),
      capacity: num('capacity'),
      requirements: body.requirements || undefined,
    });
    if (!parsed.success) {
      throw new BadRequestException({ message: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`), errorCode: 'VALIDATION' });
    }
    const f = parsed.data;
    const startsAt = new Date(f.startsAt);
    const endsAt = new Date(f.endsAt);
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
      throw new BadRequestException({ message: ['startsAt: Use an ISO date-time'], errorCode: 'VALIDATION' });
    }
    if (startsAt <= new Date()) throw new BadRequestException({ message: ['startsAt: Pick a time in the future'], errorCode: 'VALIDATION' });

    return { f, startsAt, endsAt };
  }
  async getEvent(user: AuthUser, eventId: string): Promise<OrganizerEventDetail> {
    const org = await this.mine(user);
    const [e] = await this.db.select().from(events).where(and(eq(events.id, eventId), eq(events.organizerId, org.id)));
    if (!e) throw new NotFoundException({ message: 'Event not found', errorCode: 'EVENT_NOT_FOUND' });
    return {
      id: e.id,
      title: e.title,
      description: e.description,
      category: e.category,
      startsAt: e.startsAt.toISOString(),
      endsAt: e.endsAt.toISOString(),
      venue: e.venue,
      city: e.city,
      minAge: e.minAge,
      requirements: e.requirements,
      price: e.price,
      currency: e.currency,
      capacity: e.capacity,
      seatsLeft: e.seatsLeft,
      status: e.status,
      coverUrl: e.coverUrl,
    };
  }
  /**
   * Edits a draft or published event. Bookings keep the price they were made at. Capacity
   * can't drop below the seats already sold or held.
   */
  async updateEvent(user: AuthUser, eventId: string, body: Record<string, unknown>, files: { poster?: UploadedImage[] }) {
    const org = await this.mine(user);
    const { f, startsAt, endsAt } = this.parseForm(body);
    const coverUrl = files.poster?.[0] ? await this.uploads.saveImage(files.poster[0], 'poster') : undefined;
    const [lat, lng] = CITY_COORDS[f.city as City] ?? CITY_COORDS['Addis Ababa'];
    return this.db.transaction(async (tx) => {
      const [e] = await tx.select().from(events).where(and(eq(events.id, eventId), eq(events.organizerId, org.id))).for('update');
      if (!e) throw new NotFoundException({ message: 'Event not found', errorCode: 'EVENT_NOT_FOUND' });
      if (e.status !== 'draft' && e.status !== 'published') {
        throw new ConflictException({ message: `A ${e.status} event can't be edited`, errorCode: 'NOT_EDITABLE' });
      }
      const taken = e.capacity - e.seatsLeft;
      if (f.capacity < taken) {
        throw new BadRequestException({ message: [`capacity: ${taken} seats are already sold or held`], errorCode: 'VALIDATION' });
      }
      await tx
        .update(events)
        .set({
          title: f.title,
          description: f.description,
          category: f.category,
          startsAt,
          endsAt,
          venue: f.venue,
          city: f.city,
          address: `${f.venue}, ${f.city}`,
          lat,
          lng,
          minAge: f.minAge,
          requirements: (f.requirements ?? '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10),
          price: Math.round(f.price),
          currency: f.currency,
          capacity: f.capacity,
          seatsLeft: f.capacity - taken,
          ...(coverUrl ? { coverUrl } : {}),
        })
        .where(eq(events.id, e.id));
      if (coverUrl) {
        await tx
          .insert(eventMedia)
          .values({ id: `${e.id}-cover`, eventId: e.id, type: 'image', url: coverUrl, position: 0 })
          .onConflictDoUpdate({ target: eventMedia.id, set: { url: coverUrl } });
      }
      return { id: e.id, status: e.status };
    });
  }
  /**
   * Cancels an upcoming event. It is marked cancelled first so no new seats can be held, then
   * every booking is cancelled and paid ones are refunded.
   */
  async cancelEvent(user: AuthUser, eventId: string) {
    const org = await this.mine(user);
    const [e] = await this.db
      .update(events)
      .set({ status: 'cancelled' })
      .where(and(eq(events.id, eventId), eq(events.organizerId, org.id), inArray(events.status, ['draft', 'published']), sql`${events.startsAt} > now()`))
      .returning({ id: events.id, title: events.title });
    if (!e) throw new NotFoundException({ message: 'No upcoming event with this id can be cancelled', errorCode: 'NOT_CANCELLABLE' });
    const result = await this.bookings.cancelAllForEvent(e.id, e.title);
    return { id: e.id, status: 'cancelled' as const, ...result };
  }
  /** Name, bio, city, and optional new avatar and cover images. */
  async updateProfile(user: AuthUser, body: Record<string, unknown>, files: { avatar?: UploadedImage[]; cover?: UploadedImage[] }) {
    const org = await this.mine(user);
    const parsed = organizerProfileSchema.safeParse({ name: body.name, bio: body.bio ?? '', city: body.city });
    if (!parsed.success) {
      throw new BadRequestException({ message: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`), errorCode: 'VALIDATION' });
    }
    const avatarUrl = files.avatar?.[0] ? await this.uploads.saveImage(files.avatar[0], 'avatar') : undefined;
    const coverUrl = files.cover?.[0] ? await this.uploads.saveImage(files.cover[0], 'cover') : undefined;
    const [row] = await this.db
      .update(organizers)
      .set({ ...parsed.data, ...(avatarUrl ? { avatarUrl } : {}), ...(coverUrl ? { coverUrl } : {}) })
      .where(eq(organizers.id, org.id))
      .returning();
    return toOrganizer(row);
  }
  /** Tells the organizer's followers about a newly published event. */
  private announce(org: { id: string; name: string }, eventId: string, title: string) {
    return this.notifications.notifyFollowers(org.id, { kind: 'event', title: `${org.name} announced ${title}`, link: `/events/${eventId}` });
  }
  async publish(user: AuthUser, eventId: string) {
    const org = await this.mine(user);
    if (org.status !== 'approved') throw new ForbiddenException({ message: 'Your organizer account is waiting for approval', errorCode: 'ORGANIZER_NOT_APPROVED' });
    const [row] = await this.db
      .update(events)
      .set({ status: 'published' })
      .where(and(eq(events.id, eventId), eq(events.organizerId, org.id), eq(events.status, 'draft'), sql`${events.startsAt} > now()`))
      .returning({ id: events.id, title: events.title });
    if (!row) throw new NotFoundException({ message: 'No draft with this id can be published', errorCode: 'NOT_A_DRAFT' });
    await this.announce(org, row.id, row.title);
    return { id: row.id, status: 'published' };
  }

  /** Checks a ticket in. Tickets of other organizers' events look the same as unknown ones. */
  async checkIn(user: AuthUser, qrToken: string): Promise<CheckInResult> {
    const org = await this.mine(user);
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .select({ t: tickets, b: bookings, title: events.title })
        .from(tickets)
        .innerJoin(bookings, eq(bookings.id, tickets.bookingId))
        .innerJoin(events, eq(events.id, bookings.eventId))
        .where(and(eq(tickets.qrToken, qrToken.trim()), eq(events.organizerId, org.id)))
        .for('update', { of: tickets });
      if (!row) return { ok: false, message: 'Ticket not found' };
      const summary = { id: row.b.id, quantity: row.b.quantity, eventTitle: row.title, checkedInAt: row.t.checkedInAt?.toISOString() ?? null };
      if (row.b.status !== 'confirmed') return { ok: false, message: `Booking is ${row.b.status}`, booking: summary };
      if (row.t.checkedInAt) return { ok: false, message: 'Already checked in', booking: summary };
      const now = new Date();
      await tx.update(tickets).set({ checkedInAt: now, checkedInBy: user.id }).where(eq(tickets.id, row.t.id));
      return { ok: true, message: 'Checked in', booking: { ...summary, checkedInAt: now.toISOString() } };
    });
  }

  async recentTickets(user: AuthUser): Promise<RecentTicket[]> {
    const org = await this.mine(user);
    const rows = await this.db
      .select({ bookingId: bookings.id, eventTitle: events.title, quantity: bookings.quantity, qrToken: tickets.qrToken, checkedInAt: tickets.checkedInAt })
      .from(tickets)
      .innerJoin(bookings, eq(bookings.id, tickets.bookingId))
      .innerJoin(events, eq(events.id, bookings.eventId))
      .where(and(eq(events.organizerId, org.id), eq(bookings.status, 'confirmed'), eq(events.status, 'published')))
      .orderBy(desc(bookings.createdAt))
      .limit(8);
    return rows.map((r) => ({ ...r, checkedInAt: r.checkedInAt?.toISOString() ?? null }));
  }
}
