import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectDisk, type StorageDisk } from '@nestjs/storage';
import { randomToken } from '../common/crypto.js';
import { InjectEnv } from '../config/env.module.js';
import type { Env } from '../config/env.js';
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' } as const;
/** Detects the real image type from the first bytes. The browser's MIME type is not trusted. */
export function sniff(buf: Buffer): 'jpg' | 'png' | 'webp' | undefined {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return undefined;
}
/**
 * Stores images on the `media` disk: a local folder in development, S3 or R2 when
 * STORAGE_DRIVER=s3 (see config/storage.config.ts). Callers keep the returned URL.
 */
@Injectable()
export class UploadsService {
  constructor(
    @InjectDisk('media') private readonly media: StorageDisk,
    @InjectEnv() private readonly env: Env,
  ) {}
  async saveImage(file: { buffer: Buffer; size: number }, field: string): Promise<string> {
    if (file.size > MAX_UPLOAD_BYTES) throw new BadRequestException({ message: `${field}: image is larger than 8 MB`, errorCode: 'FILE_TOO_LARGE' });
    const ext = sniff(file.buffer);
    if (!ext) throw new BadRequestException({ message: `${field}: use a JPEG, PNG or WebP image`, errorCode: 'BAD_FILE_TYPE' });
    // A new random key per upload, so browsers and CDNs can cache each file forever
    const key = `${randomToken(16)}.${ext}`;
    await this.media.put(key, file.buffer, { contentType: TYPES[ext], cacheControl: 'public, max-age=31536000, immutable' });
    // Local files stay relative, so the frontend loads them same-origin through its /api proxy
    return this.env.STORAGE_DRIVER === 'local' ? `/uploads/${key}` : this.media.url(key);
  }
}
