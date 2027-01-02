import { Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { SkipThrottle } from '../common/throttle.js';
import { z } from 'zod';
import { CurrentUser, type AuthUser } from '../common/auth.decorators.js';
import { NotificationsService } from './notifications.service.js';
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}
  /** The navbar polls this, so it is not rate limited. */
  @SkipThrottle()
  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.notifications.list(user.id);
  }
  @HttpCode(204)
  @Post('read')
  async readAll(@CurrentUser() user: AuthUser) {
    await this.notifications.markRead(user.id);
  }
  @HttpCode(204)
  @Post(':id/read')
  async read(@CurrentUser() user: AuthUser, @Param('id', { schema: z.uuid() }) id: string) {
    await this.notifications.markRead(user.id, id);
  }
}
