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

    TURNSTILE_SECRET_KEY: z.string().optional(),

    BREVO_API_KEY: z.string().optional(),
    MAIL_FROM_EMAIL: z.email().default('no-reply@eventsphere.dev'),
    MAIL_FROM_NAME: z.string().default('EventSphere'),

    STRIPE_SECRET_KEY: z.string().startsWith('sk_').optional(),
    STRIPE_WEBHOOK_SECRET: z.string().startsWith('whsec_').optional(),
    CHAPA_SECRET_KEY: z.string().optional(),
    CHAPA_WEBHOOK_SECRET: z.string().optional(),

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
  })
  .transform((env) => ({
    ...env,
    isProd: env.NODE_ENV === 'production',
    TURNSTILE_SECRET_KEY: env.TURNSTILE_SECRET_KEY || (env.NODE_ENV === 'production' ? '' : TURNSTILE_TEST_SECRET),
  }))
  .superRefine((env, ctx) => {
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
