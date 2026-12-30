import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, desc, eq, inArray, type SQL } from 'drizzle-orm';
import type { EventItem, Organizer, Review } from '@eventsphere/shared';
import type { Database } from '../db/database.js';
import { eventMedia, events, organizers, reviews } from '../db/schema.js';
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
      .select({ e: events })
      .from(events)
      .innerJoin(organizers, eq(organizers.id, events.organizerId))
      .where(and(...where))
      .orderBy(asc(events.startsAt));
    return this.withMedia(rows.map((r) => r.e));
  }

  async withMedia(rows: (typeof events.$inferSelect)[]): Promise<EventItem[]> {
    if (!rows.length) return [];
    const media = await this.db.select().from(eventMedia).where(inArray(eventMedia.eventId, rows.map((r) => r.id)));
    return rows.map((r) => toEventItem(r, media));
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
