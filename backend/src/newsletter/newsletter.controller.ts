import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Throttle } from '../common/throttle.js';
import { newsletterSubscribeSchema, newsletterTokenSchema, type NewsletterSubscribeInput } from '@eventsphere/shared';
import { Public } from '../common/auth.decorators.js';
import { NewsletterService } from './newsletter.service.js';
@Public()
@Controller('newsletter')
export class NewsletterController {
  constructor(private readonly newsletter: NewsletterService) {}
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @HttpCode(200)
  @Post('subscribe')
  subscribe(@Body({ schema: newsletterSubscribeSchema }) body: NewsletterSubscribeInput) {
    return this.newsletter.subscribe(body);
  }
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(200)
  @Post('confirm')
  confirm(@Body({ schema: newsletterTokenSchema }) body: { token: string }) {
    return this.newsletter.confirm(body.token);
  }
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(200)
  @Post('unsubscribe')
  unsubscribe(@Body({ schema: newsletterTokenSchema }) body: { token: string }) {
    return this.newsletter.unsubscribe(body.token);
  }
}
