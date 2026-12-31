import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Patch, Query } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, count, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { z } from 'zod';
import {
  adminUserQuerySchema,
  adminUserUpdateSchema,
  supportStatusSchema,
  type AdminUser,
  type AdminUserPage,
  type AdminUserQuery,
  type AdminUserUpdate,
  type SupportRequestItem,
} from '@eventsphere/shared';
import type { Database } from '../db/database.js';
import { organizers, supportRequests, users } from '../db/schema.js';
import { CurrentUser, Roles, type AuthUser } from '../common/auth.decorators.js';
import { SessionService } from '../auth/session.service.js';
const PAGE = 25;
/** Escapes % and _ so a search for "50%" matches literally. */
const likeArg = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
@Roles('admin')
@Controller('admin')
export class AdminUsersController {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly sessions: SessionService,
  ) {}
  @Get('users')
  async list(@Query({ schema: adminUserQuerySchema }) q: AdminUserQuery): Promise<AdminUserPage> {
    const where: SQL[] = [sql`${users.email} NOT LIKE 'deleted-%@deleted.invalid'`];
    if (q.q) where.push(or(ilike(users.name, likeArg(q.q)), ilike(users.email, likeArg(q.q)))!);
    if (q.role) where.push(eq(users.role, q.role));
    const filter = and(...where);
    const bookingsCount = sql<number>`(SELECT count(*)::int FROM bookings b WHERE b.user_id = ${users.id} AND b.status = 'confirmed')`;
    const rows = await this.db
      .select({ u: users, bookings: bookingsCount })
      .from(users)
      .where(filter)
      .orderBy(desc(users.createdAt))
      .limit(PAGE)
      .offset((q.page - 1) * PAGE);
    const [{ n }] = await this.db.select({ n: count() }).from(users).where(filter);
    return { users: rows.map((r) => this.view(r.u, r.bookings)), total: n };
  }
  /**
   * Suspend or restore an account, or switch admin rights. Admins can't change their own
   * account here, so nobody locks themselves out. Suspending signs the user out everywhere.
   */
  @Patch('users/:id')
  async update(@CurrentUser() me: AuthUser, @Param('id', { schema: z.uuid() }) id: string, @Body({ schema: adminUserUpdateSchema }) body: AdminUserUpdate): Promise<AdminUser> {
    if (id === me.id) throw new BadRequestException({ message: "You can't change your own account here", errorCode: 'OWN_ACCOUNT' });
    const [u] = await this.db.select().from(users).where(eq(users.id, id));
    if (!u) throw new NotFoundException({ message: 'User not found', errorCode: 'USER_NOT_FOUND' });
    let role = u.role;
    if (body.admin !== undefined) {
      if (body.admin) role = 'admin';
      else if (u.role === 'admin') {
        // Back to what the account was before: organizer if it owns an organizer profile
        const [org] = await this.db.select({ id: organizers.id }).from(organizers).where(eq(organizers.ownerId, u.id));
        role = org ? 'organizer' : 'customer';
      }
    }
    const [row] = await this.db
      .update(users)
      .set({ role, ...(body.suspended !== undefined ? { suspendedAt: body.suspended ? (u.suspendedAt ?? new Date()) : null } : {}) })
      .where(eq(users.id, id))
      .returning();
    if (body.suspended) await this.sessions.destroyAllFor(id);
    const [{ n }] = await this.db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM bookings WHERE user_id = ${id} AND status = 'confirmed'`).then((r) => r.rows);
    return this.view(row, n);
  }
  @Get('support')
  async support(@Query('status', { schema: z.enum(['open', 'resolved', 'all']).default('open') }) status: 'open' | 'resolved' | 'all'): Promise<SupportRequestItem[]> {
    const rows = await this.db
      .select({ s: supportRequests, name: users.name, email: users.email })
      .from(supportRequests)
      .leftJoin(users, eq(users.id, supportRequests.userId))
      .where(status === 'all' ? undefined : status === 'open' ? sql`${supportRequests.resolvedAt} IS NULL` : sql`${supportRequests.resolvedAt} IS NOT NULL`)
      .orderBy(desc(supportRequests.createdAt))
      .limit(100);
    return rows.map((r) => ({
      id: r.s.id,
      message: r.s.message,
      createdAt: r.s.createdAt.toISOString(),
      resolved: !!r.s.resolvedAt,
      user: r.email ? { name: r.name!, email: r.email } : null,
    }));
  }
  @Patch('support/:id')
  async setSupport(@Param('id', { schema: z.string().min(1).max(40) }) id: string, @Body({ schema: supportStatusSchema }) body: { resolved: boolean }) {
    const [row] = await this.db
      .update(supportRequests)
      .set({ resolvedAt: body.resolved ? new Date() : null })
      .where(eq(supportRequests.id, id))
      .returning({ id: supportRequests.id });
    if (!row) throw new NotFoundException({ message: 'Support request not found', errorCode: 'NOT_FOUND' });
    return { id: row.id, resolved: body.resolved };
  }
  private view(u: typeof users.$inferSelect, bookings: number): AdminUser {
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      emailVerified: !!u.emailVerifiedAt,
      suspended: !!u.suspendedAt,
      google: !!u.googleSub,
      createdAt: u.createdAt.toISOString(),
      bookings,
    };
  }
}
