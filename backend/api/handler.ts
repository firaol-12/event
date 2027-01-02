import type { Request, Response } from 'express';

type ServerlessHandler = (req: Request, res: Response) => void;

let handlerPromise: Promise<ServerlessHandler> | undefined;

function restoreRequestPath(req: Request) {
  const url = new URL(req.url, 'http://vercel.local');
  const originalPath = url.searchParams.get('__route');
  if (!originalPath) return;

  url.searchParams.delete('__route');
  req.url = `${originalPath}${url.search}`;
}

async function createHandler(): Promise<ServerlessHandler> {
  const { createApplication } = await import('../src/main.js');
  const { app } = await createApplication();
  await app.init();
  const expressApp = app.getHttpAdapter().getInstance();
  return (req, res) =>
    expressApp(req, res, (error?: unknown) => {
      if (res.writableEnded) return;
      res.status(error ? 500 : 404).end(error ? 'Internal Server Error' : 'Not Found');
    });
}

function safeErrorDetails(error: unknown) {
  const name = error instanceof Error ? error.name : 'Error';
  let firstLine = (error instanceof Error ? error.message : String(error)).split(/\r?\n/, 1)[0] ?? '';

  for (const value of new Set(
    Object.values(process.env).filter((value): value is string => value !== undefined && value !== ''),
  )) {
    firstLine = firstLine.replaceAll(value, '[redacted]');
  }
  firstLine = firstLine.replace(/\b[a-z][a-z\d+.-]*:\/\/[^\s"'<>]+/gi, '[redacted URL]');

  return { name, firstLine };
}

export default async function handler(req: Request, res: Response) {
  try {
    const expressHandler = await (handlerPromise ??= createHandler());
    restoreRequestPath(req);
    expressHandler(req, res);
  } catch (error) {
    const details = safeErrorDetails(error);
    console.error('NestJS serverless startup failed', details);
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: details.name, message: details.firstLine }));
  }
}
