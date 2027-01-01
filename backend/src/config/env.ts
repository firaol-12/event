import { z } from 'zod';

// Cloudflare's documented test secret: every token passes. Only allowed outside production.
const TURNSTILE_TEST_SECRET = '1x0000000000000000000000000000000AA';

const bool = z
  .enum(['true', 'false', '1', '0'])
  .transform((v) => v === 'true' || v === '1');

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().default(4000),
    DATABASE_URL: z.url(),
    /** Where the Next.js app runs. Used for CORS, Origin checks and links in emails. */
    FRONTEND_URL: z.url().default('http://localhost:3000'),
    /** Public URL of this API. Used for uploaded file URLs and payment callbacks. */
    API_PUBLIC_URL: z.url().default('http://localhost:4000'),
    SESSION_DAYS: z.coerce.number().int().min(1).max(90).default(7),
    UPLOAD_DIR: z.string().default('uploads'),
    /** Where uploaded images go: a local folder (development) or an S3-compatible bucket such as Cloudflare R2. */
    STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
    /** R2: https://<account id>.r2.cloudflarestorage.com. Empty for AWS S3. */
    S3_ENDPOINT: z.url().optional(),
    S3_REGION: z.string().default('auto'),
    S3_BUCKET: z.string().optional(),
    /** Public address of the bucket (R2 public domain or a CDN), e.g. https://media.example.com */
    S3_PUBLIC_URL: z.url().optional(),
    AWS_ACCESS_KEY_ID: z.string().optional(),
    AWS_SECRET_ACCESS_KEY: z.string().optional(),

    TURNSTILE_SECRET_KEY: z.string().optional(),

    // ── Email (Gmail SMTP via Nodemailer) ────────────────────────────────
    SMTP_HOST: z.string().default('smtp.gmail.com'),
    SMTP_PORT: z.coerce.number().int().default(587),
    SMTP_USER: z.email().optional(),
    SMTP_PASS: z.string().optional(),
    MAIL_FROM_EMAIL: z.email().default('no-reply@elite-events.dev'),
    MAIL_FROM_NAME: z.string().default('Elite Events'),

    STRIPE_SECRET_KEY: z.string().startsWith('sk_').optional(),
    STRIPE_WEBHOOK_SECRET: z.string().startsWith('whsec_').optional(),

    /** Google sign-in (OAuth client of type "Web application"). Both empty = the Google button explains it's not set up. */
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
    /** Defaults to FRONTEND_URL + /api/auth/google/callback; add exactly this URL in the Google console. */
    GOOGLE_REDIRECT_URI: z.url().optional(),

    /** Enables the one-click demo accounts on the login page. */
    DEMO_LOGIN: bool.default(false),
    /** Optional. With a key, the assistant uses Gemini; without one, it uses the built-in rules. */
    GEMINI_API_KEY: z.string().optional(),
    GEMINI_MODEL: z.string().default('gemini-2.5-flash'),
    /** Optional Brevo contact list id. Kept for backwards compat; the contact sync is a no-op unless you re-implement it. */
    BREVO_NEWSLETTER_LIST_ID: z.coerce.number().int().positive().optional(),
  })  .transform((env) => ({
    ...env,
    isProd: env.NODE_ENV === 'production',
    TURNSTILE_SECRET_KEY: env.TURNSTILE_SECRET_KEY || (env.NODE_ENV === 'production' ? '' : TURNSTILE_TEST_SECRET),
  }))
  .superRefine((env, ctx) => {
    if (env.STORAGE_DRIVER === 's3') {
      for (const key of ['S3_BUCKET', 'S3_PUBLIC_URL', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY'] as const) {
        if (!env[key]) ctx.addIssue({ code: 'custom', path: [key], message: 'Required when STORAGE_DRIVER=s3' });
      }
    }
    // SMTP: if one credential is set, both must be set, and MAIL_FROM_EMAIL must match SMTP_USER
    const hasUser = !!env.SMTP_USER;
    const hasPass = !!env.SMTP_PASS;
    if (hasUser && !hasPass) {
      ctx.addIssue({ code: 'custom', path: ['SMTP_PASS'], message: 'Required when SMTP_USER is set' });
    }
    if (hasPass && !hasUser) {
      ctx.addIssue({ code: 'custom', path: ['SMTP_USER'], message: 'Required when SMTP_PASS is set' });
    }
    if (hasUser && env.MAIL_FROM_EMAIL !== env.SMTP_USER) {
      ctx.addIssue({ code: 'custom', path: ['MAIL_FROM_EMAIL'], message: 'MAIL_FROM_EMAIL must equal SMTP_USER when SMTP is configured' });
    }
    if (!env.isProd) return;
    if (!env.TURNSTILE_SECRET_KEY) ctx.addIssue({ code: 'custom', path: ['TURNSTILE_SECRET_KEY'], message: 'Required in production' });
    if (env.TURNSTILE_SECRET_KEY === TURNSTILE_TEST_SECRET)
      ctx.addIssue({ code: 'custom', path: ['TURNSTILE_SECRET_KEY'], message: 'The test secret is not allowed in production' });
    if (env.STRIPE_SECRET_KEY && !env.STRIPE_WEBHOOK_SECRET)
      ctx.addIssue({ code: 'custom', path: ['STRIPE_WEBHOOK_SECRET'], message: 'Required when Stripe is enabled' });
  });

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  // `KEY=` in a .env file means "not set"
  const cleaned = Object.fromEntries(Object.entries(source).filter(([, v]) => v !== undefined && v.trim() !== ''));
  const parsed = envSchema.safeParse(cleaned);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment:\n${lines}`);
  }
  return parsed.data;
}
