import { CanActivate, ExecutionContext, HttpException, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

// Small in-memory rate limiter. Replaces @nestjs/throttler, which cannot load on Vercel with NestJS 12.
type Limit = { limit: number; ttl: number };
const DEFAULT: Limit = { limit: 300, ttl: 60_000 };

export const Throttle = (options: { default: Limit }) => SetMetadata('throttle', options.default);
export const SkipThrottle = () => SetMetadata('skipThrottle', true);

@Injectable()
export class ThrottleGuard implements CanActivate {
  private readonly hits = new Map<string, { count: number; resetAt: number }>();

  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext) {
    if (ctx.getType() !== 'http' || process.env.NODE_ENV === 'test') return true;
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>('skipThrottle', targets)) return true;

    const { limit, ttl } = this.reflector.getAllAndOverride<Limit>('throttle', targets) ?? DEFAULT;
    const key = `${ctx.getClass().name}.${ctx.getHandler().name}:${ctx.switchToHttp().getRequest().ip}`;
    const now = Date.now();
    if (this.hits.size > 10_000) for (const [k, v] of this.hits) if (v.resetAt <= now) this.hits.delete(k);

    let entry = this.hits.get(key);
    if (!entry || entry.resetAt <= now) this.hits.set(key, (entry = { count: 0, resetAt: now + ttl }));
    if (++entry.count > limit) throw new HttpException('Too many requests, try again shortly', 429);
    return true;
  }
}
