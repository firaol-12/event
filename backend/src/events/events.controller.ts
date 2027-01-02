import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { Throttle } from '../common/throttle.js';
import { reviewSchema, type ReviewInput } from '@eventsphere/shared';
import { z } from 'zod';
import { CurrentUser, Public, type AuthUser } from '../common/auth.decorators.js';
import { EventsService } from './events.service.js';

const id = z.string().min(1).max(100);

@Controller()
export class EventsController {
  constructor(private readonly events: EventsService) {}

  /** `?upcoming=true` returns only events that can still be booked. */
  @Public()
  @Get('events')
  list(
    @Query({ schema: z.object({ organizerId: id.optional(), upcoming: z.enum(['true', 'false']).optional() }) })
    q: { organizerId?: string; upcoming?: 'true' | 'false' },
  ) {
    return this.events.list({ organizerId: q.organizerId, upcomingOnly: q.upcoming === 'true' });
  }

  @Public()
  @Get('events/:id')
  get(@Param('id', { schema: id }) eventId: string) {
    return this.events.get(eventId);
  }

  @Public()
  @Get('events/:id/reviews')
  reviews(@Param('id', { schema: id }) eventId: string) {
    return this.events.reviews(eventId);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('events/:id/reviews')
  review(@CurrentUser() user: AuthUser, @Param('id', { schema: id }) eventId: string, @Body({ schema: reviewSchema }) body: ReviewInput) {
    return this.events.addReview(user, eventId, body);
  }

  @Public()
  @Get('organizers')
  organizers() {
    return this.events.organizers();
  }

  @Public()
  @Get('organizers/:id')
  organizer(@Param('id', { schema: id }) organizerId: string) {
    return this.events.organizer(organizerId);
  }
}
