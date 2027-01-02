import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Throttle } from '../common/throttle.js';
import { assistantSchema } from '@eventsphere/shared';
import { CurrentUser, Public, type AuthUser } from '../common/auth.decorators.js';
import { AssistantService } from './assistant.service.js';

@Controller('assistant')
export class AssistantController {
  constructor(private readonly assistant: AssistantService) {}

  /** Works signed out too; booking tools then ask the user to sign in. */
  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @HttpCode(200)
  @Post()
  ask(@CurrentUser() user: AuthUser | undefined, @Body({ schema: assistantSchema }) body: { message: string }) {
    return this.assistant.respond(body.message, user);
  }
}
