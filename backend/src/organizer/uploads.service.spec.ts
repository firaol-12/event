import { describe, expect, it } from 'vitest';
import { InMemoryDisk, S3Disk } from '@nestjs/storage';
import type { Env } from '../config/env.js';
import { loadEnv } from '../config/env.js';
import { storageOptions } from '../config/storage.config.js';
import { UploadsService } from './uploads.service.js';
const png = { buffer: Buffer.from('89504e470d0a1a0a0000000d4948445200000001', 'hex'), size: 20 };
describe('UploadsService', () => {
  it('stores real images with a random key and returns the bucket URL with S3', async () => {
    const disk = new InMemoryDisk({ publicUrl: 'https://media.example.com' });
    const s = new UploadsService(disk, { STORAGE_DRIVER: 's3' } as Env);
    const url = await s.saveImage(png, 'poster');
    expect(url).toMatch(/^https:\/\/media\.example\.com\/[\w-]+\.png$/);
    const [key] = disk.keys();
    expect((await disk.stat(key)).contentType).toBe('image/png');
  });
  it('returns a relative /uploads path for the local disk and refuses non-images', async () => {
    const disk = new InMemoryDisk({ publicUrl: 'http://localhost:4000/uploads' });
    const s = new UploadsService(disk, { STORAGE_DRIVER: 'local' } as Env);
    expect(await s.saveImage(png, 'avatar')).toMatch(/^\/uploads\/[\w-]+\.png$/);
    await expect(s.saveImage({ buffer: Buffer.from('<svg onload=alert(1)>'), size: 21 }, 'avatar')).rejects.toMatchObject({ response: { errorCode: 'BAD_FILE_TYPE' } });
    expect(disk.keys()).toHaveLength(1);
  });
  it('requires bucket settings for STORAGE_DRIVER=s3 and builds an S3 disk', () => {
    expect(() => loadEnv({ DATABASE_URL: 'postgres://x@localhost/x', STORAGE_DRIVER: 's3' })).toThrow(/S3_BUCKET/);
    const env = loadEnv({
      DATABASE_URL: 'postgres://x@localhost/x',
      STORAGE_DRIVER: 's3',
      S3_BUCKET: 'media',
      S3_ENDPOINT: 'https://acc.r2.cloudflarestorage.com',
      S3_PUBLIC_URL: 'https://media.example.com',
      AWS_ACCESS_KEY_ID: 'id',
      AWS_SECRET_ACCESS_KEY: 'secret',
    });
    expect(storageOptions(env).disks?.media).toBeInstanceOf(S3Disk);
  });
});
