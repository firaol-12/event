import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { DrizzleModule } from '@nestjs/drizzle';
import { ScheduleModule } from '@nestjs/schedule';
import { StorageModule } from '@nestjs/storage';
import { storageOptions } from './config/storage.config.js';
import { drizzle } from 'drizzle-orm/node-postgres';
import { ENV, EnvModule } from './config/env.module.js';
import type { Env } from './config/env.js';
import { OriginGuard } from './common/origin.guard.js';
import { ThrottleGuard } from './common/throttle.js';
import { AuthModule } from './auth/auth.module.js';
import { SessionGuard } from './auth/session.guard.js';
import { HealthController } from './health.controller.js';
import { EventsModule } from './events/events.module.js';
import { BookingsModule } from './bookings/bookings.module.js';
import { OrganizerModule } from './organizer/organizer.module.js';
import { AdminModule } from './admin/admin.module.js';
import { AssistantModule } from './assistant/assistant.module.js';
import { SocialModule } from './social/social.module.js';
import { NewsletterModule } from './newsletter/newsletter.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';

@Module({
  imports: [
    EnvModule,
    DrizzleModule.forRootAsync({
      inject: [ENV],
      useFactory: (env: Env) => ({ drizzle, connection: env.DATABASE_URL }),
    }),
    ScheduleModule.forRoot(),
    StorageModule.forRootAsync({ inject: [ENV], useFactory: storageOptions }),
    AuthModule,
    NotificationsModule,
    EventsModule,
    BookingsModule,
    OrganizerModule,
    AdminModule,
    AssistantModule,
    SocialModule,
    NewsletterModule,
  ],
  controllers: [HealthController],
  providers: [
    // Order matters: reject cross-site writes, then rate limit, then authenticate
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useClass: ThrottleGuard },
    { provide: APP_GUARD, useExisting: SessionGuard },
  ],
})
export class AppModule {}
