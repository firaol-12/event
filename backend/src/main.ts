import { StandardSchemaValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmetImport from 'helmet';
import type { RequestHandler } from 'express';
import { resolve } from 'node:path';
import { AppModule } from './app.module.js';
import { loadEnv, type Env } from './config/env.js';

// Vercel's type check reads helmet's CommonJS types, so unwrap the default export by hand
const helmet = ((helmetImport as any).default ?? helmetImport) as (options?: object) => RequestHandler;

/** Middleware and pipes shared by the server and the e2e tests. */
export function configureApp(app: NestExpressApplication, env: Env) {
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
  return app;
}

export async function createApplication() {
  const env = loadEnv();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true });
  configureApp(app, env);
  return { app, env };
}

if (import.meta.main) {
  const { app, env } = await createApplication();
  app.enableShutdownHooks();
  await app.listen(env.PORT);
  console.log(`Elite Events API on http://localhost:${env.PORT}`);
}
