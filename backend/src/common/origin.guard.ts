import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { InjectEnv } from '../config/env.module.js';
import type { Env } from '../config/env.js';
import { SKIP_ORIGIN_KEY } from './auth.decorators.js';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF defence in depth on top of SameSite=Lax cookies: a state-changing request that
 * comes from a browser must come from our frontend. Webhooks opt out with @SkipOriginCheck().
 */
@Injectable()
export class OriginGuard implements CanActivate {
  private readonly allowed: Set<string>;

  constructor(
    private readonly reflector: Reflector,
    @InjectEnv() env: Env,
  ) {
    this.allowed = new Set([new URL(env.FRONTEND_URL).origin, new URL(env.API_PUBLIC_URL).origin]);
  }

  canActivate(ctx: ExecutionContext) {
    if (ctx.getType() !== 'http') return true;
    const req = ctx.switchToHttp().getRequest<Request>();
    if (SAFE.has(req.method)) return true;
    if (this.reflector.getAllAndOverride<boolean>(SKIP_ORIGIN_KEY, [ctx.getHandler(), ctx.getClass()])) return true;
    const origin = req.headers.origin;
    // No Origin header: not a browser cross-site request (curl, server-to-server). Cookies still required for auth.
    if (!origin || this.allowed.has(origin)) return true;
    throw new ForbiddenException({ message: 'Cross-site request blocked', errorCode: 'BAD_ORIGIN' });
  }
}
