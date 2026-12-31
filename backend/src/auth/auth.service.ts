import { ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, gt, isNull } from 'drizzle-orm';
import type { Response } from 'express';
import type { ForgotPasswordInput, LoginInput, RegisterInput, ResetPasswordInput, Role, SessionUser } from '@eventsphere/shared';
import { InjectEnv } from '../config/env.module.js';
import type { Env } from '../config/env.js';
import type { Database } from '../db/database.js';
import { emailTokens, organizers, users } from '../db/schema.js';
import { hashPassword, randomToken, sha256, shortId, verifyPassword } from '../common/crypto.js';
import { MailService } from '../mail/mail.service.js';
import { DEFAULT_AVATAR, DEFAULT_COVER, DEMO_EMAILS } from '../db/seed-data.js';
import type { GoogleProfile } from './google.service.js';
import { SessionService } from './session.service.js';
import { TurnstileService } from './turnstile.service.js';

const VERIFY_HOURS = 24;
const RESET_MINUTES = 60;

// Used when the email is unknown, so a failed login takes as long as a wrong password.
let dummyHash: Promise<string> | undefined;
const suspended = () => new ForbiddenException({ message: 'This account is suspended. Contact support.', errorCode: 'ACCOUNT_SUSPENDED' });

@Injectable()
export class AuthService {
  private readonly log = new Logger(AuthService.name);

  constructor(
    @InjectDrizzle() private readonly db: Database,
    @InjectEnv() private readonly env: Env,
    private readonly sessions: SessionService,
    private readonly turnstile: TurnstileService,
    private readonly mail: MailService,
  ) {}

  /**
   * Creates the account and sends the verification email. The answer is the same whether or
   * not the email is already registered, so the endpoint can't be used to find accounts.
   */
  async register(input: RegisterInput, ip: string | undefined) {
    await this.turnstile.verify(input.turnstileToken, ip);
    const email = input.email.toLowerCase();
    const [existing] = await this.db.select().from(users).where(eq(users.email, email));
    let devVerifyUrl: string | undefined;

    if (existing) {
      if (!existing.emailVerifiedAt) devVerifyUrl = await this.sendVerification(existing);
      else this.log.log(`Registration attempt for an existing account (${existing.id})`);
    } else {
      const passwordHash = await hashPassword(input.password);
      const user = await this.db.transaction(async (tx) => {
        const [u] = await tx
          .insert(users)
          .values({ name: input.name, email, passwordHash, role: input.accountType })
          .returning();
        if (input.accountType === 'organizer') {
          const orgName = input.organizationName!;
          const base = orgName.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 20) || 'org';
          await tx.insert(organizers).values({
            id: `org-${shortId(8)}`,
            ownerId: u.id,
            name: orgName,
            handle: `${base}${shortId(4)}`,
            status: 'pending',
            avatarUrl: DEFAULT_AVATAR,
            coverUrl: DEFAULT_COVER,
            city: 'Addis Ababa',
          });
        }
        return u;
      });
      devVerifyUrl = await this.sendVerification(user);
    }
    return { email, ...(devVerifyUrl ? { devVerifyUrl } : {}) };
  }

  /** Returns the link itself only when email is disabled in development, so the flow can be tested. */
  private async sendVerification(user: { id: string; name: string; email: string }) {
    const token = randomToken();
    await this.db.insert(emailTokens).values({
      tokenHash: sha256(token),
      userId: user.id,
      expiresAt: new Date(Date.now() + VERIFY_HOURS * 3_600_000),
    });
    const link = `${this.env.FRONTEND_URL}/verify-email?token=${token}`;
    await this.mail.verifyEmail({ email: user.email, name: user.name }, link);
    return !this.mail.enabled && !this.env.isProd ? link : undefined;
  }

  async resendVerification(emailRaw: string) {
    const [user] = await this.db.select().from(users).where(eq(users.email, emailRaw.toLowerCase()));
    if (user && !user.emailVerifiedAt) await this.sendVerification(user);
  }

  async verifyEmail(token: string, res: Response): Promise<SessionUser> {
    const tokenHash = sha256(token);
    const userId = await this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(emailTokens)
        .set({ usedAt: new Date() })
        .where(and(eq(emailTokens.tokenHash, tokenHash), eq(emailTokens.purpose, 'verify'), isNull(emailTokens.usedAt), gt(emailTokens.expiresAt, new Date())))
        .returning({ userId: emailTokens.userId });
      if (!row) throw new NotFoundException({ message: 'This link is invalid or has expired', errorCode: 'TOKEN_INVALID' });
      await tx.update(users).set({ emailVerifiedAt: new Date() }).where(and(eq(users.id, row.userId), isNull(users.emailVerifiedAt)));
      return row.userId;
    });
    await this.sessions.create(userId, res);
    return this.sessionUser(userId);
  }

  /**
   * Emails a one-hour reset link. The answer is the same for unknown emails, so the endpoint
   * can't be used to find accounts. Older unused reset links stop working.
   */
  async forgotPassword(input: ForgotPasswordInput, ip: string | undefined) {
    await this.turnstile.verify(input.turnstileToken, ip);
    const [user] = await this.db.select().from(users).where(eq(users.email, input.email.toLowerCase()));
    if (!user) return {};
    const token = randomToken();
    await this.db.transaction(async (tx) => {
      await tx
        .update(emailTokens)
        .set({ usedAt: new Date() })
        .where(and(eq(emailTokens.userId, user.id), eq(emailTokens.purpose, 'reset'), isNull(emailTokens.usedAt)));
      await tx.insert(emailTokens).values({
        tokenHash: sha256(token),
        userId: user.id,
        purpose: 'reset',
        expiresAt: new Date(Date.now() + RESET_MINUTES * 60_000),
      });
    });
    const link = `${this.env.FRONTEND_URL}/reset-password?token=${token}`;
    await this.mail.passwordReset({ email: user.email, name: user.name }, link);
    return !this.mail.enabled && !this.env.isProd ? { devResetUrl: link } : {};
  }
  /**
   * Sets the new password, signs the user out on every device and signs them in here.
   * Opening the emailed link proves the user owns the address, so it also counts as verified.
   */
  async resetPassword(input: ResetPasswordInput, res: Response): Promise<SessionUser> {
    const passwordHash = await hashPassword(input.password);
    const userId = await this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(emailTokens)
        .set({ usedAt: new Date() })
        .where(and(eq(emailTokens.tokenHash, sha256(input.token)), eq(emailTokens.purpose, 'reset'), isNull(emailTokens.usedAt), gt(emailTokens.expiresAt, new Date())))
        .returning({ userId: emailTokens.userId });
      if (!row) throw new NotFoundException({ message: 'This reset link is invalid or has expired', errorCode: 'TOKEN_INVALID' });
      const [u] = await tx.select({ verified: users.emailVerifiedAt }).from(users).where(eq(users.id, row.userId));
      await tx.update(users).set({ passwordHash, emailVerifiedAt: u?.verified ?? new Date() }).where(eq(users.id, row.userId));
      return row.userId;
    });
    await this.sessions.destroyAllFor(userId);
    await this.sessions.create(userId, res);
    return this.sessionUser(userId);
  }
  async login(input: LoginInput, ip: string | undefined, res: Response): Promise<SessionUser> {
    await this.turnstile.verify(input.turnstileToken, ip);
    const [user] = await this.db.select().from(users).where(eq(users.email, input.email.toLowerCase()));
    dummyHash ??= hashPassword('not-a-real-password-1');
    // Google-only accounts have no password, so they fail here like a wrong password
    const ok = await verifyPassword(input.password, user?.passwordHash ?? (await dummyHash));
    if (!user || !ok) throw new UnauthorizedException({ message: 'Wrong email or password', errorCode: 'BAD_CREDENTIALS' });
    if (user.suspendedAt) throw suspended();
    if (!user.emailVerifiedAt) {
      throw new ForbiddenException({ message: 'Confirm your email first. We can send the link again.', errorCode: 'EMAIL_NOT_VERIFIED' });
    }
    await this.sessions.create(user.id, res);
    return this.sessionUser(user.id);
  }

  /**
   * Finds or creates the account for a verified Google identity and returns its id.
   * Linking by email is allowed only because Google verified the address. If the matching
   * account was never verified, its password is dropped: someone could have registered the
   * address first to take over the account once its owner signs in with Google.
   */
  async googleSignIn(g: GoogleProfile, intent: { type: 'customer' | 'organizer'; organizationName?: string }): Promise<string> {
    if (!g.emailVerified) throw new ForbiddenException({ message: 'Your Google email is not verified', errorCode: 'GOOGLE_EMAIL_UNVERIFIED' });
    return this.db.transaction(async (tx) => {
      const [bySub] = await tx.select().from(users).where(eq(users.googleSub, g.sub));
      if (bySub?.suspendedAt) throw suspended();
      if (bySub) return bySub.id;

      const [byEmail] = await tx.select().from(users).where(eq(users.email, g.email));
      if (byEmail?.suspendedAt) throw suspended();
      if (byEmail) {
        await tx
          .update(users)
          .set({
            googleSub: g.sub,
            emailVerifiedAt: byEmail.emailVerifiedAt ?? new Date(),
            ...(byEmail.emailVerifiedAt ? {} : { passwordHash: null }),
            avatarUrl: byEmail.avatarUrl ?? g.picture ?? null,
          })
          .where(eq(users.id, byEmail.id));
        return byEmail.id;
      }

      const [u] = await tx
        .insert(users)
        .values({ name: g.name.slice(0, 80), email: g.email, passwordHash: null, googleSub: g.sub, role: intent.type, avatarUrl: g.picture, emailVerifiedAt: new Date() })
        .returning({ id: users.id });
      if (intent.type === 'organizer') {
        const orgName = intent.organizationName || `${g.name}'s events`;
        const base = orgName.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 20) || 'org';
        await tx.insert(organizers).values({
          id: `org-${shortId(8)}`,
          ownerId: u.id,
          name: orgName,
          handle: `${base}${shortId(4)}`,
          status: 'pending',
          avatarUrl: g.picture ?? DEFAULT_AVATAR,
          coverUrl: DEFAULT_COVER,
          city: 'Addis Ababa',
        });
      }
      return u.id;
    });
  }

  get demoEnabled() {
    return this.env.DEMO_LOGIN;
  }

  async demoLogin(role: Role, res: Response): Promise<SessionUser> {
    if (!this.env.DEMO_LOGIN) throw new NotFoundException();
    const [user] = await this.db.select().from(users).where(eq(users.email, DEMO_EMAILS[role]));
    if (!user) throw new ConflictException({ message: 'Demo data is missing. Run npm run db:seed', errorCode: 'NO_DEMO_DATA' });
    await this.sessions.create(user.id, res);
    return this.sessionUser(user.id);
  }

  async sessionUser(userId: string): Promise<SessionUser> {
    const [row] = await this.db
      .select({ user: users, organizerId: organizers.id, organizerStatus: organizers.status })
      .from(users)
      .leftJoin(organizers, eq(organizers.ownerId, users.id))
      .where(eq(users.id, userId));
    if (!row) throw new UnauthorizedException();
    const u = row.user;
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      avatarUrl: u.avatarUrl ?? DEFAULT_AVATAR,
      emailVerified: !!u.emailVerifiedAt,
      hasPassword: !!u.passwordHash,
      ...(row.organizerId ? { organizerId: row.organizerId, organizerStatus: row.organizerStatus! } : {}),
    };
  }
}
