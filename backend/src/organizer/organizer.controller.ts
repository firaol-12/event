import { Body, Controller, Get, HttpCode, Param, Post, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { z } from 'zod';
import { checkInSchema } from '@eventsphere/shared';
import { CurrentUser, Roles, type AuthUser } from '../common/auth.decorators.js';
import { OrganizerService } from './organizer.service.js';
import { MAX_UPLOAD_BYTES } from './uploads.service.js';

type Files = { poster?: Express.Multer.File[]; panorama?: Express.Multer.File[] };

@Roles('organizer')
@Controller('organizer')
export class OrganizerController {
  constructor(private readonly organizer: OrganizerService) {}

  @Get('overview')
  overview(@CurrentUser() user: AuthUser) {
    return this.organizer.overview(user);
  }

  /** multipart/form-data: the event fields, `intent` (draft | publish), and optional `poster` and `panorama` images. */
  @Post('events')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'poster', maxCount: 1 },
        { name: 'panorama', maxCount: 1 },
      ],
      { storage: memoryStorage(), limits: { fileSize: MAX_UPLOAD_BYTES, files: 2, fields: 30, fieldSize: 8 * 1024 } },
    ),
  )
  create(@CurrentUser() user: AuthUser, @Body() body: Record<string, unknown>, @UploadedFiles() files: Files = {}) {
    return this.organizer.createEvent(user, body, files);
  }

  @HttpCode(200)
  @Post('events/:id/publish')
  publish(@CurrentUser() user: AuthUser, @Param('id', { schema: z.string().min(1).max(100) }) id: string) {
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
