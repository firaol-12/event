import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, desc, eq, inArray, type SQL } from 'drizzle-orm';
import type { EventItem, Organizer, Review, ReviewInput } from '@eventsphere/shared';
import type { Database } from '../db/database.js';
import { bookings, eventMedia, events, organizers, reviews } from '../db/schema.js';
import { shortId } from '../common/crypto.js';
import type { AuthUser } from '../common/auth.decorators.js';
import { DEFAULT_AVATAR } from '../db/seed-data.js';
import { toEventItem, toOrganizer } from './event.mapper.js';

/** Statuses anyone may see. Drafts are visible only in the organizer portal. */
const PUBLIC_STATUSES = ['published', 'completed', 'cancelled'] as const;

@Injectable()
export class EventsService {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  /** Events from approved organizers, with their media. */
  async list(filter: { organizerId?: string; ids?: string[]; upcomingOnly?: boolean } = {}): Promise<EventItem[]> {
    const where: SQL[] = [eq(organizers.status, 'approved')];
    where.push(filter.upcomingOnly ? eq(events.status, 'published') : inArray(events.status, [...PUBLIC_STATUSES]));
    if (filter.organizerId) where.push(eq(events.organizerId, filter.organizerId));
    if (filter.ids) {
      if (!filter.ids.length) return [];
      where.push(inArray(events.id, filter.ids));
    }
    const rows = await this.db
      .select({ e: events, o: organizers })
      .from(events)
      .innerJoin(organizers, eq(organizers.id, events.organizerId))
      .where(and(...where))
      .orderBy(asc(events.startsAt));
    if (!rows.length) return [];
    const media = await this.db.select().from(eventMedia).where(inArray(eventMedia.eventId, rows.map((r) => r.e.id)));
    return rows.map((r) => toEventItem(r.e, media, r.o));
  }

  async get(id: string): Promise<EventItem> {
    const [event] = await this.list({ ids: [id] });
    if (!event) throw new NotFoundException({ message: 'Event not found', errorCode: 'EVENT_NOT_FOUND' });
    return event;
  }

  async reviews(eventId: string): Promise<Review[]> {
    const rows = await this.db.select().from(reviews).where(eq(reviews.eventId, eventId)).orderBy(desc(reviews.createdAt));
    return rows.map(({ id, eventId: e, userName, avatarUrl, rating, comment }) => ({ id, eventId: e, userName, avatarUrl, rating, comment }));
  }

  /** Only guests with a confirmed booking can review, once per event. */
  async addReview(user: AuthUser, eventId: string, input: ReviewInput): Promise<Review> {
    await this.get(eventId);
    const [booked] = await this.db
      .select({ id: bookings.id })
      .from(bookings)
      .where(and(eq(bookings.eventId, eventId), eq(bookings.userId, user.id), eq(bookings.status, 'confirmed')))
      .limit(1);
    if (!booked) throw new ForbiddenException({ message: 'Only guests who booked this event can review it', errorCode: 'NOT_A_GUEST' });
    const [first, ...rest] = user.name.split(' ');
    const [row] = await this.db
      .insert(reviews)
      .values({
        id: `r-${shortId(10)}`,
        eventId,
        userId: user.id,
        userName: rest.length ? `${first} ${rest[0][0]}.` : first,
        avatarUrl: user.avatarUrl ?? DEFAULT_AVATAR,
        rating: input.rating,
        comment: input.comment,
      })
      .onConflictDoNothing()
      .returning();
    if (!row) throw new ConflictException({ message: 'You already reviewed this event', errorCode: 'ALREADY_REVIEWED' });
    return { id: row.id, eventId, userName: row.userName, avatarUrl: row.avatarUrl, rating: row.rating, comment: row.comment };
  }

  async organizers(): Promise<Organizer[]> {
    const rows = await this.db.select().from(organizers).where(eq(organizers.status, 'approved')).orderBy(desc(organizers.followers));
    return rows.map(toOrganizer);
  }

  async organizer(id: string): Promise<Organizer> {
    const [row] = await this.db.select().from(organizers).where(and(eq(organizers.id, id), eq(organizers.status, 'approved')));
    if (!row) throw new NotFoundException({ message: 'Organizer not found', errorCode: 'ORGANIZER_NOT_FOUND' });
    return toOrganizer(row);
  }
}
