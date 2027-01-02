import { Controller, Get, Logger, Query, Req, Res } from '@nestjs/common';
import { Throttle } from '../common/throttle.js';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { InjectEnv } from '../config/env.module.js';
import type { Env } from '../config/env.js';
import { randomToken } from '../common/crypto.js';
import { Public } from '../common/auth.decorators.js';
import { AuthService } from './auth.service.js';
import { GoogleService } from './google.service.js';
import { SessionService } from './session.service.js';

const FLOW_COOKIE = 'es_google';
const FLOW_MINUTES = 10;

const startSchema = z.object({
  next: z.string().max(200).optional(),
  type: z.enum(['customer', 'organizer']).default('customer'),
  org: z.string().trim().min(2).max(120).optional(),
});
type StartQuery = z.infer<typeof startSchema>;

const flowSchema = z.object({
  state: z.string(),
  nonce: z.string(),
  verifier: z.string(),
  next: z.string().optional(),
  type: z.enum(['customer', 'organizer']),
  org: z.string().optional(),
});

/** Only same-site paths, so the redirect after sign-in can't send people to another site. */
const safeNext = (next?: string) =>
  next && next.startsWith('/') && !next.startsWith('//') && !next.includes('\\') ? next : undefined;

const homeFor = { customer: '/tickets', organizer: '/dashboard', admin: '/admin' } as const;

/**
 * Browser-facing Google sign-in. Both routes are full-page navigations through the
 * frontend's /api proxy, so the cookies they set belong to the frontend's origin.
 */
@Public()
@Controller('auth/google')
export class GoogleController {
  private readonly log = new Logger(GoogleController.name);

  constructor(
    @InjectEnv() private readonly env: Env,
    private readonly google: GoogleService,
    private readonly auth: AuthService,
    private readonly sessions: SessionService,
  ) {}

  private back(res: Response, error: string, flow?: { type: 'customer' | 'organizer' }) {
    const page = flow?.type === 'organizer' ? '/register?type=organizer' : '/login';
    const url = new URL(page, this.env.FRONTEND_URL);
    url.searchParams.set('error', error);
    res.redirect(302, url.toString());
  }

  private cookieOpts() {
    return { httpOnly: true, secure: this.env.isProd, sameSite: 'lax' as const, path: '/' };
  }

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Get()
  start(@Query({ schema: startSchema }) q: StartQuery, @Res() res: Response) {
    if (!this.google.enabled) return this.back(res, 'google_disabled', q);
    const flow = { state: randomToken(), nonce: randomToken(), verifier: randomToken(48), next: safeNext(q.next), type: q.type, org: q.org };
    res.cookie(FLOW_COOKIE, JSON.stringify(flow), { ...this.cookieOpts(), maxAge: FLOW_MINUTES * 60_000 });
    res.redirect(302, this.google.authorizeUrl(flow));
  }

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Get('callback')
  async callback(@Req() req: Request, @Res() res: Response, @Query('code') code?: string, @Query('state') state?: string, @Query('error') error?: string) {
    const raw = (req.cookies as Record<string, string> | undefined)?.[FLOW_COOKIE];
    res.clearCookie(FLOW_COOKIE, this.cookieOpts());
    let flow: z.infer<typeof flowSchema> | undefined;
    try {
      flow = flowSchema.parse(JSON.parse(raw ?? ''));
    } catch {
      return this.back(res, 'google_state');
    }
    if (error) return this.back(res, 'google_cancelled', flow);
    // The state must match the one we stored in this browser: blocks login CSRF
    if (!code || !state || state !== flow.state) return this.back(res, 'google_state', flow);

    try {
      const profile = await this.google.exchange(code, flow.verifier, flow.nonce);
      const userId = await this.auth.googleSignIn(profile, { type: flow.type, organizationName: flow.org });
      await this.sessions.create(userId, res);
      const user = await this.auth.sessionUser(userId);
      res.redirect(302, new URL(flow.next ?? homeFor[user.role], this.env.FRONTEND_URL).toString());
    } catch (err) {
      this.log.warn(`Google sign-in failed: ${(err as Error).message}`);
      return this.back(res, (err as { response?: { errorCode?: string } }).response?.errorCode === 'GOOGLE_EMAIL_UNVERIFIED' ? 'google_unverified' : 'google_failed', flow);
    }
  }
}
