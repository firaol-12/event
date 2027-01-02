import { Body, Controller, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import { Throttle } from '../common/throttle.js';
import type { Request, Response } from 'express';
import { z } from 'zod';
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  registerSchema,
  resendVerificationSchema,
  verifyEmailSchema,
  type ForgotPasswordInput,
  type LoginInput,
  type ResetPasswordInput,
  type RegisterInput,
  type Role,
  type SessionUser,
} from '@eventsphere/shared';
import { CurrentUser, Public, type AuthUser } from '../common/auth.decorators.js';
import { AuthService } from './auth.service.js';
import { SessionService } from './session.service.js';
import { GoogleService } from './google.service.js';

const strict = { default: { limit: 10, ttl: 60_000 } };

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionService,
    private readonly google: GoogleService,
  ) {}

  @Public()
  @Throttle(strict)
  @Post('register')
  register(@Body({ schema: registerSchema }) body: RegisterInput, @Req() req: Request) {
    return this.auth.register(body, req.ip);
  }

  @Public()
  @Throttle(strict)
  @HttpCode(200)
  @Post('verify-email')
  verify(@Body({ schema: verifyEmailSchema }) body: { token: string }, @Res({ passthrough: true }) res: Response) {
    return this.auth.verifyEmail(body.token, res);
  }

  @Public()
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @HttpCode(204)
  @Post('resend-verification')
  async resend(@Body({ schema: resendVerificationSchema }) body: { email: string }) {
    await this.auth.resendVerification(body.email);
  }

  @Public()
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @HttpCode(200)
  @Post('forgot-password')
  forgot(@Body({ schema: forgotPasswordSchema }) body: ForgotPasswordInput, @Req() req: Request) {
    return this.auth.forgotPassword(body, req.ip);
  }
  @Public()
  @Throttle(strict)
  @HttpCode(200)
  @Post('reset-password')
  reset(@Body({ schema: resetPasswordSchema }) body: ResetPasswordInput, @Res({ passthrough: true }) res: Response) {
    return this.auth.resetPassword(body, res);
  }
  @Public()
  @Throttle(strict)
  @HttpCode(200)
  @Post('login')
  login(@Body({ schema: loginSchema }) body: LoginInput, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.auth.login(body, req.ip, res);
  }

  @Public()
  @Throttle(strict)
  @HttpCode(200)
  @Post('demo-login')
  demo(
    @Body('role', { schema: z.enum(['customer', 'organizer', 'admin']) }) role: Role,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.auth.demoLogin(role, res);
  }

  @Public()
  @HttpCode(204)
  @Post('logout')
  async logout(@CurrentUser() user: AuthUser | undefined, @Res({ passthrough: true }) res: Response) {
    await this.sessions.destroy(user?.sessionHash, res);
  }

  /** Always 200, with `user: null` when signed out, so the frontend can check quietly. */
  @Public()
  @Get('me')
  async me(@CurrentUser() user: AuthUser | undefined): Promise<{ user: SessionUser | null; demoLogin: boolean; googleLogin: boolean }> {
    return { user: user ? await this.auth.sessionUser(user.id) : null, demoLogin: this.auth.demoEnabled, googleLogin: this.google.enabled };
  }
}
