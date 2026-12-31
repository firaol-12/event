import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, gt, isNull, ne } from 'drizzle-orm';
import type { Response } from 'express';
import type { ChangeEmailInput, ChangePasswordInput, DeleteAccountInput, ProfileInput, SessionUser } from '@eventsphere/shared';
import { InjectEnv } from '../config/env.module.js';
import type { Env } from '../config/env.js';
import type { Database } from '../db/database.js';
import { bookings, emailTokens, events, organizers, users } from '../db/schema.js';
import { hashPassword, randomToken, sha256, verifyPassword } from '../common/crypto.js';
import type { AuthUser } from '../common/auth.decorators.js';
import { MailService } from '../mail/mail.service.js';
import { AuthService } from './auth.service.js';
import { SessionService } from './session.service.js';
const CHANGE_HOURS = 24;
/** Settings the signed-in user changes on their own account. */
@Injectable()
export class AccountService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    @InjectEnv() private readonly env: Env,
    private readonly auth: AuthService,
    private readonly sessions: SessionService,
    private readonly mail: MailService,
  ) {}
  async updateProfile(user: AuthUser, input: ProfileInput): Promise<SessionUser> {
    await this.db.update(users).set({ name: input.name }).where(eq(users.id, user.id));
    return this.auth.sessionUser(user.id);
  }
  /** Accounts with a password must give it; Google-only accounts can set a first password. */
  private async checkPassword(userId: string, current: string | undefined) {
    const [u] = await this.db.select().from(users).where(eq(users.id, userId));
    if (!u) throw new NotFoundException();
    if (u.passwordHash && !(current && (await verifyPassword(current, u.passwordHash)))) {
      throw new BadRequestException({ message: 'Your current password is wrong', errorCode: 'BAD_PASSWORD' });
    }
    return u;
  }
  /** Changes the password and signs out every other device. */
  async changePassword(user: AuthUser, input: ChangePasswordInput, res: Response): Promise<SessionUser> {
    await this.checkPassword(user.id, input.currentPassword);
    await this.db.update(users).set({ passwordHash: await hashPassword(input.newPassword) }).where(eq(users.id, user.id));
    await this.sessions.destroyAllFor(user.id);
    await this.sessions.create(user.id, res);
    return this.auth.sessionUser(user.id);
  }
  /**
   * Sends a confirmation link to the new address. Nothing changes until it is opened.
   * If the address belongs to another account, no mail is sent, but the answer is the same.
   */
  async requestEmailChange(user: AuthUser, input: ChangeEmailInput) {
    const u = await this.checkPassword(user.id, input.currentPassword);
    const newEmail = input.newEmail.toLowerCase();
    if (newEmail === u.email) throw new BadRequestException({ message: 'That is already your email', errorCode: 'SAME_EMAIL' });
    const [taken] = await this.db.select({ id: users.id }).from(users).where(eq(users.email, newEmail));
    if (taken) return { newEmail };
    const token = randomToken();
    await this.db.transaction(async (tx) => {
      await tx
        .update(emailTokens)
        .set({ usedAt: new Date() })
        .where(and(eq(emailTokens.userId, u.id), eq(emailTokens.purpose, 'email_change'), isNull(emailTokens.usedAt)));
      await tx.insert(emailTokens).values({
        tokenHash: sha256(token),
        userId: u.id,
        purpose: 'email_change',
        newEmail,
        expiresAt: new Date(Date.now() + CHANGE_HOURS * 3_600_000),
      });
    });
    const link = `${this.env.FRONTEND_URL}/verify-email?change=1&token=${token}`;
    await this.mail.confirmNewEmail({ email: newEmail, name: u.name }, link);
    return { newEmail, ...(!this.mail.enabled && !this.env.isProd ? { devConfirmUrl: link } : {}) };
  }
  /** Opened from the link in the new inbox. Works without a session, like email verification. */
  async confirmEmailChange(token: string, res: Response): Promise<SessionUser> {
    const { userId, oldEmail, name, newEmail } = await this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(emailTokens)
        .set({ usedAt: new Date() })
        .where(and(eq(emailTokens.tokenHash, sha256(token)), eq(emailTokens.purpose, 'email_change'), isNull(emailTokens.usedAt), gt(emailTokens.expiresAt, new Date())))
        .returning({ userId: emailTokens.userId, newEmail: emailTokens.newEmail });
      if (!row?.newEmail) throw new NotFoundException({ message: 'This link is invalid or has expired', errorCode: 'TOKEN_INVALID' });
      const [taken] = await tx.select({ id: users.id }).from(users).where(and(eq(users.email, row.newEmail), ne(users.id, row.userId)));
      if (taken) throw new ConflictException({ message: 'That email is used by another account', errorCode: 'EMAIL_TAKEN' });
      const [before] = await tx.select().from(users).where(eq(users.id, row.userId));
      if (!before) throw new NotFoundException({ message: 'This link is invalid or has expired', errorCode: 'TOKEN_INVALID' });
      await tx.update(users).set({ email: row.newEmail, emailVerifiedAt: new Date() }).where(eq(users.id, row.userId));
      return { userId: row.userId, oldEmail: before.email, name: before.name, newEmail: row.newEmail };
    });
    await this.mail.emailChanged({ email: oldEmail, name }, newEmail).catch(() => undefined);
    await this.sessions.destroyAllFor(userId);
    await this.sessions.create(userId, res);
    return this.auth.sessionUser(userId);
  }
  /**
   * Removes the personal data and signs out everywhere. The row stays, renamed, because past
   * bookings and check-ins of organizers point to it. Refused while the user still has
   * upcoming tickets or upcoming published events, so nobody loses a paid seat by accident.
   */
  async deleteAccount(user: AuthUser, input: DeleteAccountInput, res: Response) {
    if (user.role === 'admin') throw new ForbiddenException({ message: 'Admin accounts cannot be deleted here', errorCode: 'ADMIN_ACCOUNT' });
    await this.checkPassword(user.id, input.currentPassword);
    const now = new Date();
    const [ticket] = await this.db
      .select({ id: bookings.id })
      .from(bookings)
      .innerJoin(events, eq(events.id, bookings.eventId))
      .where(and(eq(bookings.userId, user.id), eq(bookings.status, 'confirmed'), gt(events.startsAt, now)))
      .limit(1);
    if (ticket) throw new ConflictException({ message: 'Cancel your upcoming tickets first', errorCode: 'HAS_UPCOMING_TICKETS' });
    const [event] = await this.db
      .select({ id: events.id })
      .from(events)
      .innerJoin(organizers, eq(organizers.id, events.organizerId))
      .where(and(eq(organizers.ownerId, user.id), eq(events.status, 'published'), gt(events.startsAt, now)))
      .limit(1);
    if (event) throw new ConflictException({ message: 'Cancel your upcoming events first', errorCode: 'HAS_UPCOMING_EVENTS' });
    await this.db.transaction(async (tx) => {
      await tx.delete(emailTokens).where(eq(emailTokens.userId, user.id));
      await tx.update(organizers).set({ ownerId: null }).where(eq(organizers.ownerId, user.id));
      await tx
        .update(users)
        .set({ name: 'Deleted user', email: `deleted-${user.id}@deleted.invalid`, passwordHash: null, googleSub: null, avatarUrl: null, role: 'customer' })
        .where(eq(users.id, user.id));
    });
    await this.sessions.destroyAllFor(user.id);
    await this.sessions.destroy(undefined, res);
  }
}
