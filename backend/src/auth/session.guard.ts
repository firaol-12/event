import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '@eventsphere/shared';
import { PUBLIC_KEY, ROLES_KEY, type AuthedRequest } from '../common/auth.decorators.js';
import { SESSION_COOKIE, SessionService } from './session.service.js';

/**
 * Global guard. Attaches the signed-in user (if any) to every request, then enforces
 * @Public() and @Roles(). Routes without @Public() need a session.
 */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionService,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    if (ctx.getType() !== 'http') return true;
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const token = (req.cookies as Record<string, string> | undefined)?.[SESSION_COOKIE];
    req.user = await this.sessions.resolve(token);

    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, targets)) return true;
    if (!req.user) throw new UnauthorizedException({ message: 'Sign in to continue', errorCode: 'UNAUTHENTICATED' });

    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, targets);
    if (roles?.length && !roles.includes(req.user.role)) {
      throw new ForbiddenException({ message: 'Your account cannot do this', errorCode: 'FORBIDDEN_ROLE' });
    }
    return true;
  }
}
