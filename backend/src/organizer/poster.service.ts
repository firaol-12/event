import { BadRequestException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { z } from 'zod';
import { CATEGORIES, CITIES, type PosterReading } from '@eventsphere/shared';
import { InjectEnv } from '../config/env.module.js';
import type { Env } from '../config/env.js';
import { MAX_UPLOAD_BYTES, sniff } from './uploads.service.js';
const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' } as const;
const localTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
/** The model's answer is untrusted: anything that doesn't fit is dropped, not passed on. */
const reading = z.object({
  title: z.string().trim().min(1).max(120).optional().catch(undefined),
  description: z.string().trim().max(4000).optional().catch(undefined),
  category: z.enum(CATEGORIES.map((c) => c.id) as [string, ...string[]]).optional().catch(undefined),
  startsAt: localTime.optional().catch(undefined),
  endsAt: localTime.optional().catch(undefined),
  venue: z.string().trim().max(120).optional().catch(undefined),
  city: z.string().trim().max(60).optional().catch(undefined),
  price: z.number().min(0).max(1_000_000).optional().catch(undefined),
  currency: z.enum(['ETB', 'USD']).optional().catch(undefined),
  minAge: z.number().int().min(0).max(99).optional().catch(undefined),
});
const PROMPT = `You read event posters for an Ethiopian ticketing site. Extract the event details from the image.
Rules:
- Only fill a field when the poster shows it. Leave it out when unsure. Never invent details.
- startsAt / endsAt: local time in Addis Ababa as YYYY-MM-DDTHH:mm. If the year is missing, use the next upcoming date. Ethiopian-calendar dates must be converted to Gregorian.
- city: one of ${CITIES.join(', ')} when it matches, else the city as written.
- price: the lowest ticket price as a number, without currency. 0 when the poster says free.
- description: 1 to 3 short sentences in English based on the poster text.`;
/** Reads an event poster with Gemini vision and returns form values for the organizer to check. */
@Injectable()
export class PosterService {
  private readonly log = new Logger(PosterService.name);
  constructor(@InjectEnv() private readonly env: Env) {}
  get enabled() {
    return !!this.env.GEMINI_API_KEY;
  }
  async read(file: { buffer: Buffer; size: number } | undefined): Promise<PosterReading> {
    if (!this.env.GEMINI_API_KEY) {
      throw new ServiceUnavailableException({ message: 'Poster reading is turned off on this server (no GEMINI_API_KEY). Fill in the form by hand.', errorCode: 'AI_UNAVAILABLE' });
    }
    if (!file) throw new BadRequestException({ message: 'poster: choose an image first', errorCode: 'NO_FILE' });
    if (file.size > MAX_UPLOAD_BYTES) throw new BadRequestException({ message: 'poster: image is larger than 8 MB', errorCode: 'FILE_TOO_LARGE' });
    const ext = sniff(file.buffer);
    if (!ext) throw new BadRequestException({ message: 'poster: use a JPEG, PNG or WebP image', errorCode: 'BAD_FILE_TYPE' });
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.env.GEMINI_MODEL)}:generateContent`;
    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': this.env.GEMINI_API_KEY },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: PROMPT }, { inlineData: { mimeType: MIME[ext], data: file.buffer.toString('base64') } }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
            responseSchema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                description: { type: 'string' },
                category: { type: 'string', enum: CATEGORIES.map((c) => c.id) },
                startsAt: { type: 'string' },
                endsAt: { type: 'string' },
                venue: { type: 'string' },
                city: { type: 'string' },
                price: { type: 'number' },
                currency: { type: 'string', enum: ['ETB', 'USD'] },
                minAge: { type: 'integer' },
              },
            },
          },
        }),
        signal: AbortSignal.timeout(25_000),
      });
    } catch (err) {
      this.log.warn(`Gemini poster request failed: ${(err as Error).message}`);
      throw this.unavailable();
    }
    if (!res.ok) {
      this.log.warn(`Gemini poster request answered ${res.status}`);
      throw this.unavailable();
    }
    const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      throw this.unavailable();
    }
    const parsed = reading.safeParse(raw);
    if (!parsed.success) throw this.unavailable();
    return Object.fromEntries(Object.entries(parsed.data).filter(([, v]) => v !== undefined && v !== '')) as PosterReading;
  }
  private unavailable() {
    return new ServiceUnavailableException({ message: "We couldn't read this poster right now. Fill in the form by hand or try again.", errorCode: 'AI_FAILED' });
  }
}
