import { Body, Controller, Get, HttpCode, Param, Patch, Post, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Throttle } from '../common/throttle.js';
import { z } from 'zod';
import { checkInSchema } from '@eventsphere/shared';
import { CurrentUser, Roles, type AuthUser } from '../common/auth.decorators.js';
import { OrganizerService } from './organizer.service.js';
import { MAX_UPLOAD_BYTES } from './uploads.service.js';
import { PosterService } from './poster.service.js';

type Files = { poster?: Express.Multer.File[] };
type ProfileFiles = { avatar?: Express.Multer.File[]; cover?: Express.Multer.File[] };
const eventId = z.string().min(1).max(100);
const posterUpload = () =>
  FileFieldsInterceptor(
    [{ name: 'poster', maxCount: 1 }],
    { storage: memoryStorage(), limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 30, fieldSize: 8 * 1024 } },
  );

@Roles('organizer')
@Controller('organizer')
export class OrganizerController {
  constructor(
    private readonly organizer: OrganizerService,
    private readonly poster: PosterService,
  ) {}
  /** Tells the event form whether the "Read poster" button works on this server. */
  @Get('poster/status')
  posterStatus() {
    return { enabled: this.poster.enabled };
  }
  /** multipart/form-data with `poster`. Returns form values guessed from the image; nothing is saved. */
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  @HttpCode(200)
  @Post('poster/read')
  @UseInterceptors(posterUpload())
  readPoster(@UploadedFiles() files: Files = {}) {
    return this.poster.read(files.poster?.[0]);
  }

  @Get('overview')
  overview(@CurrentUser() user: AuthUser) {
    return this.organizer.overview(user);
  }

  /** multipart/form-data: the event fields, `intent` (draft | publish), and an optional `poster` image. */
  @Post('events')
  @UseInterceptors(posterUpload())
  create(@CurrentUser() user: AuthUser, @Body() body: Record<string, unknown>, @UploadedFiles() files: Files = {}) {
    return this.organizer.createEvent(user, body, files);
  }

  @Get('events/:id')
  getEvent(@CurrentUser() user: AuthUser, @Param('id', { schema: eventId }) id: string) {
    return this.organizer.getEvent(user, id);
  }
  /** Same multipart fields as create; `poster` replaces the cover when present. */
  @Patch('events/:id')
  @UseInterceptors(posterUpload())
  update(@CurrentUser() user: AuthUser, @Param('id', { schema: eventId }) id: string, @Body() body: Record<string, unknown>, @UploadedFiles() files: Files = {}) {
    return this.organizer.updateEvent(user, id, body, files);
  }
  @HttpCode(200)
  @Post('events/:id/cancel')
  cancel(@CurrentUser() user: AuthUser, @Param('id', { schema: eventId }) id: string) {
    return this.organizer.cancelEvent(user, id);
  }
  /** multipart/form-data: name, bio, city, and optional `avatar` and `cover` images. */
  @Patch('profile')
  @UseInterceptors(
    FileFieldsInterceptor(
      [{ name: 'avatar', maxCount: 1 }, { name: 'cover', maxCount: 1 }],
      { storage: memoryStorage(), limits: { fileSize: MAX_UPLOAD_BYTES, files: 2, fields: 10, fieldSize: 4 * 1024 } },
    ),
  )
  profile(@CurrentUser() user: AuthUser, @Body() body: Record<string, unknown>, @UploadedFiles() files: ProfileFiles = {}) {
    return this.organizer.updateProfile(user, body, files);
  }
  @HttpCode(200)
  @Post('events/:id/publish')
  publish(@CurrentUser() user: AuthUser, @Param('id', { schema: eventId }) id: string) {
    return this.organizer.publish(user, id);
  }

  @HttpCode(200)
  @Post('check-in')
  checkIn(@CurrentUser() user: AuthUser, @Body({ schema: checkInSchema }) body: { qrToken: string }) {
    return this.organizer.checkIn(user, body.qrToken);
  }

  @Get('tickets/recent')
  recent(@CurrentUser() user: AuthUser) {
    return this.organizer.recentTickets(user);
  }
}
