import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, gt, isNull, lt } from 'drizzle-orm';
import type { Response } from 'express';
import { InjectEnv } from '../config/env.module.js';
import type { Env } from '../config/env.js';
import type { Database } from '../db/database.js';
import { sessions, users } from '../db/schema.js';
import { randomToken, sha256 } from '../common/crypto.js';
import type { AuthUser } from '../common/auth.decorators.js';

export const SESSION_COOKIE = 'es_session';

@Injectable()
export class SessionService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    @InjectEnv() private readonly env: Env,
  ) {}

  async create(userId: string, res: Response) {
    const token = randomToken();
    const expiresAt = new Date(Date.now() + this.env.SESSION_DAYS * 86_400_000);
    await this.db.insert(sessions).values({ tokenHash: sha256(token), userId, expiresAt });
    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: this.env.isProd,
      sameSite: 'lax',
      path: '/',
      expires: expiresAt,
    });
  }

  async resolve(token: string | undefined): Promise<AuthUser | undefined> {
    if (!token || token.length > 100) return undefined;
    const tokenHash = sha256(token);
    const [row] = await this.db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        avatarUrl: users.avatarUrl,
        emailVerifiedAt: users.emailVerifiedAt,
      })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, new Date()), isNull(users.suspendedAt)));
    if (!row) return undefined;
    const { emailVerifiedAt, ...rest } = row;
    return { ...rest, emailVerified: !!emailVerifiedAt, sessionHash: tokenHash };
  }

  async destroy(sessionHash: string | undefined, res: Response) {
    if (sessionHash) await this.db.delete(sessions).where(eq(sessions.tokenHash, sessionHash));
    res.clearCookie(SESSION_COOKIE, { path: '/', httpOnly: true, sameSite: 'lax', secure: this.env.isProd });
  }

  /** Signs the user out everywhere, e.g. after a password change. */
  destroyAllFor(userId: string) {
    return this.db.delete(sessions).where(eq(sessions.userId, userId));
  }

  purgeExpired() {
    return this.db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  }
}
