import { Body, Controller, Get, NotFoundException, Param, Patch } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { NotificationsService } from '../notifications/notifications.service.js';
import { desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { organizerStatusSchema, type AdminOverview, type OrganizerStatus } from '@eventsphere/shared';
import type { Database } from '../db/database.js';
import { organizers } from '../db/schema.js';
import { Roles } from '../common/auth.decorators.js';
import { toOrganizer } from '../events/event.mapper.js';

@Roles('admin')
@Controller('admin')
export class AdminController {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly notifications: NotificationsService,
  ) {}

  @Get('overview')
  async overview(): Promise<AdminOverview> {
    const [stats] = (
      await this.db.execute<AdminOverview['stats']>(sql`
        SELECT
          (SELECT count(*)::int FROM users) AS users,
          (SELECT count(*)::int FROM organizers WHERE status = 'approved') AS organizers,
          (SELECT count(*)::int FROM events WHERE status = 'published') AS "liveEvents",
          (SELECT coalesce(sum(quantity), 0)::int FROM bookings WHERE status = 'confirmed') AS "ticketsSold"
      `)
    ).rows;
    // Pending applications first
    const rows = await this.db
      .select()
      .from(organizers)
      .orderBy(sql`${organizers.status} = 'pending' DESC`, desc(organizers.createdAt));
    return { stats, organizers: rows.map(toOrganizer) };
  }

  /** Approve, reject, or suspend (reject an approved organizer). Their events disappear from public lists. */
  @Patch('organizers/:id')
  async setStatus(
    @Param('id', { schema: z.string().min(1).max(100) }) id: string,
    @Body({ schema: organizerStatusSchema }) body: { status: Exclude<OrganizerStatus, 'pending'> },
  ) {
    const [row] = await this.db.update(organizers).set({ status: body.status }).where(eq(organizers.id, id)).returning();
    if (!row) throw new NotFoundException({ message: 'Organizer not found', errorCode: 'ORGANIZER_NOT_FOUND' });
    await this.notifications.notify(row.ownerId, {
      kind: 'account',
      title: body.status === 'approved' ? 'Your organizer account is approved' : 'Your organizer account was not approved',
      body: body.status === 'approved' ? 'You can publish events now.' : 'Contact support if you think this is a mistake.',
      link: '/dashboard',
    });
    return toOrganizer(row);
  }
}
