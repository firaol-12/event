import { resolve } from 'node:path';
import { LocalDisk, S3Disk, type StorageModuleOptions } from '@nestjs/storage';
import type { Env } from './env.js';
/**
 * One public disk, `media`, for posters, covers and avatars. Locally the files land in
 * UPLOAD_DIR and are served at /uploads (the frontend loads them through its /api proxy);
 * with STORAGE_DRIVER=s3 they go to the bucket and are served from S3_PUBLIC_URL.
 */
export function storageOptions(env: Env): StorageModuleOptions {
  if (env.STORAGE_DRIVER === 's3') {
    return {
      disks: {
        media: new S3Disk({
          bucket: env.S3_BUCKET!,
          region: env.S3_REGION,
          endpoint: env.S3_ENDPOINT,
          publicUrl: env.S3_PUBLIC_URL!,
          credentials: { accessKeyId: env.AWS_ACCESS_KEY_ID!, secretAccessKey: env.AWS_SECRET_ACCESS_KEY! },
          timeout: 20_000,
        }),
      },
    };
  }
  return { disks: { media: new LocalDisk({ root: resolve(env.UPLOAD_DIR), publicUrl: `${env.API_PUBLIC_URL}/uploads` }) } };
}
