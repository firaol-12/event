import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { Throttle } from '../common/throttle.js';
import { z } from 'zod';
import { organizerMessageSchema, type OrganizerMessageInput } from '@eventsphere/shared';
import { CurrentUser, Public, Roles, type AuthUser } from '../common/auth.decorators.js';
import { SocialService } from './social.service.js';
const id = z.string().min(1).max(100);
@Controller()
export class SocialController {
  constructor(private readonly social: SocialService) {}
  @Public()
  @Get('organizers/:id/follow')
  state(@CurrentUser() user: AuthUser | undefined, @Param('id', { schema: id }) organizerId: string) {
    return this.social.followState(user, organizerId);
  }
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Put('organizers/:id/follow')
  follow(@CurrentUser() user: AuthUser, @Param('id', { schema: id }) organizerId: string) {
    return this.social.setFollow(user, organizerId, true);
  }
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Delete('organizers/:id/follow')
  unfollow(@CurrentUser() user: AuthUser, @Param('id', { schema: id }) organizerId: string) {
    return this.social.setFollow(user, organizerId, false);
  }
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('organizers/:id/messages')
  async message(@CurrentUser() user: AuthUser, @Param('id', { schema: id }) organizerId: string, @Body({ schema: organizerMessageSchema }) body: OrganizerMessageInput) {
    const m = await this.social.sendMessage(user, organizerId, body);
    return { id: m.id };
  }
  @Roles('organizer')
  @Get('organizer/messages')
  inbox(@CurrentUser() user: AuthUser) {
    return this.social.inbox(user);
  }
  @Roles('organizer')
  @HttpCode(204)
  @Post('organizer/messages/:id/read')
  async read(@CurrentUser() user: AuthUser, @Param('id', { schema: z.uuid() }) messageId: string) {
    await this.social.markRead(user, messageId);
  }
}
