import { StandardSchemaValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { resolve } from 'node:path';
import { AppModule } from './app.module.js';
import { loadEnv } from './config/env.js';

export async function createApp() {
  const env = loadEnv();
  // rawBody keeps the exact bytes Stripe signed, for webhook verification
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true });
  // Requests arrive through the Next.js proxy, so trust X-Forwarded-For from it (rate limits use req.ip)
  app.set('trust proxy', process.env.TRUST_PROXY ?? 'loopback');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cookieParser());
  app.enableCors({ origin: env.FRONTEND_URL, credentials: true });
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useStaticAssets(resolve(env.UPLOAD_DIR), {
    prefix: '/uploads/',
    maxAge: '30d',
    immutable: true,
    index: false,
    dotfiles: 'deny',
  });
  app.enableShutdownHooks();
  return { app, env };
}

if (import.meta.main) {
  const { app, env } = await createApp();
  await app.listen(env.PORT);
  console.log(`EventSphere API on http://localhost:${env.PORT}`);
}
