import { Controller, Get, Param, Query } from '@nestjs/common';
import { z } from 'zod';
import { Public } from '../common/auth.decorators.js';
import { EventsService } from './events.service.js';

const id = z.string().min(1).max(100);

@Public()
@Controller()
export class EventsController {
  constructor(private readonly events: EventsService) {}

  /** `?upcoming=true` returns only events that can still be booked. */
  @Get('events')
  list(
    @Query({ schema: z.object({ organizerId: id.optional(), upcoming: z.enum(['true', 'false']).optional() }) })
    q: { organizerId?: string; upcoming?: 'true' | 'false' },
  ) {
    return this.events.list({ organizerId: q.organizerId, upcomingOnly: q.upcoming === 'true' });
  }

  @Get('events/:id')
  get(@Param('id', { schema: id }) eventId: string) {
    return this.events.get(eventId);
  }

  @Get('events/:id/reviews')
  reviews(@Param('id', { schema: id }) eventId: string) {
    return this.events.reviews(eventId);
  }

  @Get('organizers')
  organizers() {
    return this.events.organizers();
  }

  @Get('organizers/:id')
  organizer(@Param('id', { schema: id }) organizerId: string) {
    return this.events.organizer(organizerId);
  }
}
