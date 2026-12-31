import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import type { FollowState, OrganizerMessage, OrganizerMessageInput } from '@eventsphere/shared';
import type { Database } from '../db/database.js';
import { follows, organizerMessages, organizers } from '../db/schema.js';
import type { AuthUser } from '../common/auth.decorators.js';
import { NotificationsService } from '../notifications/notifications.service.js';
/** Following organizers and messaging them. */
@Injectable()
export class SocialService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly notifications: NotificationsService,
  ) {}
  private async approved(organizerId: string) {
    const [o] = await this.db.select().from(organizers).where(and(eq(organizers.id, organizerId), eq(organizers.status, 'approved')));
    if (!o) throw new NotFoundException({ message: 'Organizer not found', errorCode: 'ORGANIZER_NOT_FOUND' });
    return o;
  }
  async followState(user: AuthUser | undefined, organizerId: string): Promise<FollowState> {
    const o = await this.approved(organizerId);
    if (!user) return { following: false, followers: o.followers };
    const [f] = await this.db.select().from(follows).where(and(eq(follows.userId, user.id), eq(follows.organizerId, o.id)));
    return { following: !!f, followers: o.followers };
  }
  /** Idempotent: following twice counts once. The counter changes in the same transaction. */
  async setFollow(user: AuthUser, organizerId: string, follow: boolean): Promise<FollowState> {
    const o = await this.approved(organizerId);
    if (o.ownerId === user.id) throw new BadRequestException({ message: "You can't follow your own organizer page", errorCode: 'OWN_ORGANIZER' });
    const followers = await this.db.transaction(async (tx) => {
      const changed = follow
        ? await tx.insert(follows).values({ userId: user.id, organizerId: o.id }).onConflictDoNothing().returning()
        : await tx.delete(follows).where(and(eq(follows.userId, user.id), eq(follows.organizerId, o.id))).returning();
      const delta = changed.length ? (follow ? 1 : -1) : 0;
      const [row] = await tx
        .update(organizers)
        .set({ followers: sql`greatest(${organizers.followers} + ${delta}, 0)` })
        .where(eq(organizers.id, o.id))
        .returning({ followers: organizers.followers });
      return row.followers;
    });
    return { following: follow, followers };
  }
  async sendMessage(user: AuthUser, organizerId: string, input: OrganizerMessageInput) {
    const o = await this.approved(organizerId);
    if (o.ownerId === user.id) throw new BadRequestException({ message: "You can't message your own organizer page", errorCode: 'OWN_ORGANIZER' });
    const [m] = await this.db
      .insert(organizerMessages)
      .values({ organizerId: o.id, userId: user.id, senderName: user.name, senderEmail: user.email, body: input.body })
      .returning({ id: organizerMessages.id });
    await this.notifications.notify(o.ownerId, { kind: 'message', title: `New message from ${user.name}`, body: input.body.slice(0, 140), link: '/dashboard/messages' });
    return { id: m.id, organizerId: o.id, ownerId: o.ownerId, organizerName: o.name };
  }
  /** The inbox of the organizer owned by this user, newest first. */
  async inbox(user: AuthUser): Promise<OrganizerMessage[]> {
    const rows = await this.db
      .select({ m: organizerMessages })
      .from(organizerMessages)
      .innerJoin(organizers, eq(organizers.id, organizerMessages.organizerId))
      .where(eq(organizers.ownerId, user.id))
      .orderBy(desc(organizerMessages.createdAt))
      .limit(100);
    return rows.map(({ m }) => ({ id: m.id, senderName: m.senderName, senderEmail: m.senderEmail, body: m.body, createdAt: m.createdAt.toISOString(), read: !!m.readAt }));
  }
  async markRead(user: AuthUser, messageId: string) {
    const org = this.db.select({ id: organizers.id }).from(organizers).where(eq(organizers.ownerId, user.id));
    await this.db
      .update(organizerMessages)
      .set({ readAt: new Date() })
      .where(and(eq(organizerMessages.id, messageId), inArray(organizerMessages.organizerId, org), isNull(organizerMessages.readAt)));
  }
}
