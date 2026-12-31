import { Injectable, Logger } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, count, desc, eq, isNull, sql } from 'drizzle-orm';
import type { NotificationKind, NotificationList } from '@eventsphere/shared';
import type { Database } from '../db/database.js';
import { follows, notifications } from '../db/schema.js';
export interface NewNotification {
  kind: NotificationKind;
  title: string;
  body?: string;
  link?: string;
}
/**
 * Writes and reads in-app notifications. Writing never throws: a failed notification must not
 * undo the booking, payment or message that caused it.
 */
@Injectable()
export class NotificationsService {
  private readonly log = new Logger(NotificationsService.name);
  constructor(@InjectDrizzle() private readonly db: Database) {}
  async notify(userId: string | null | undefined, n: NewNotification) {
    if (!userId) return;
    try {
      await this.db.insert(notifications).values({ userId, kind: n.kind, title: n.title.slice(0, 200), body: (n.body ?? '').slice(0, 500), link: n.link ?? null });
    } catch (err) {
      this.log.error(`Notification for ${userId} failed: ${(err as Error).message}`);
    }
  }
  /** One INSERT … SELECT for every follower, so a big organizer doesn't mean thousands of queries. */
  async notifyFollowers(organizerId: string, n: NewNotification) {
    try {
      await this.db.execute(sql`
        INSERT INTO ${notifications} (user_id, kind, title, body, link)
        SELECT ${follows.userId}, ${n.kind}, ${n.title.slice(0, 200)}, ${(n.body ?? '').slice(0, 500)}, ${n.link ?? null}
        FROM ${follows} WHERE ${follows.organizerId} = ${organizerId}
      `);
    } catch (err) {
      this.log.error(`Follower notifications for ${organizerId} failed: ${(err as Error).message}`);
    }
  }
  async list(userId: string): Promise<NotificationList> {
    const rows = await this.db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(20);
    const [{ n }] = await this.db.select({ n: count() }).from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
    return {
      items: rows.map((r) => ({ id: r.id, kind: r.kind, title: r.title, body: r.body, link: r.link, createdAt: r.createdAt.toISOString(), read: !!r.readAt })),
      unread: n,
    };
  }
  async markRead(userId: string, id?: string) {
    await this.db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(and(eq(notifications.userId, userId), isNull(notifications.readAt), ...(id ? [eq(notifications.id, id)] : [])));
  }
}
