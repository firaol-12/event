import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';
import type { Role } from '@eventsphere/shared';
import type { Request } from 'express';

/** The user attached to the request by SessionGuard. */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl: string | null;
  emailVerified: boolean;
  sessionHash: string;
}

export type AuthedRequest = Request & { user?: AuthUser };

export const PUBLIC_KEY = 'auth:public';
export const ROLES_KEY = 'auth:roles';

/** Route needs no session. The user is still attached when a valid cookie is present. */
export const Public = () => SetMetadata(PUBLIC_KEY, true);
/** Route needs a session with one of these roles. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  return ctx.switchToHttp().getRequest<AuthedRequest>().user;
});

export const SKIP_ORIGIN_KEY = 'origin:skip';
/** For webhooks: the caller is a payment provider, not our frontend. */
export const SkipOriginCheck = () => SetMetadata(SKIP_ORIGIN_KEY, true);
