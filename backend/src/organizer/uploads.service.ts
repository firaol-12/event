import { BadRequestException, Injectable } from '@nestjs/common';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { InjectEnv } from '../config/env.module.js';
import type { Env } from '../config/env.js';
import { randomToken } from '../common/crypto.js';

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

/** Detects the real image type from the first bytes. The browser's MIME type is not trusted. */
export function sniff(buf: Buffer): 'jpg' | 'png' | 'webp' | undefined {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return undefined;
}

/** Stores images on local disk under UPLOAD_DIR, served at /uploads. Swap for S3/R2 in production. */
@Injectable()
export class UploadsService {
  private readonly dir: string;

  constructor(@InjectEnv() env: Env) {
    this.dir = resolve(env.UPLOAD_DIR);
  }

  async saveImage(file: { buffer: Buffer; size: number }, field: string): Promise<string> {
    if (file.size > MAX_UPLOAD_BYTES) throw new BadRequestException({ message: `${field}: image is larger than 8 MB`, errorCode: 'FILE_TOO_LARGE' });
    const ext = sniff(file.buffer);
    if (!ext) throw new BadRequestException({ message: `${field}: use a JPEG, PNG or WebP image`, errorCode: 'BAD_FILE_TYPE' });
    const name = `${randomToken(16)}.${ext}`;
    await mkdir(this.dir, { recursive: true });
    await writeFile(join(this.dir, name), file.buffer, { flag: 'wx' });
    // Relative on purpose: the frontend serves it same-origin through its /api proxy
    return `/uploads/${name}`;
  }
}
