import { Global, Module } from '@nestjs/common';
import { MailService } from '../mail/mail.service.js';
import { AuthController } from './auth.controller.js';
import { GoogleController } from './google.controller.js';
import { GoogleService } from './google.service.js';
import { AuthService } from './auth.service.js';
import { SessionGuard } from './session.guard.js';
import { SessionService } from './session.service.js';
import { TurnstileService } from './turnstile.service.js';

@Global()
@Module({
  controllers: [AuthController, GoogleController],
  providers: [AuthService, GoogleService, SessionService, TurnstileService, MailService, SessionGuard],
  exports: [SessionService, MailService, SessionGuard],
})
export class AuthModule {}
