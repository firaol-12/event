# Deploying to Vercel

This guide covers deploying the **frontend** to Vercel. The backend (NestJS API) needs a separate deployment to Railway, Render, or any Node.js host.

## What Was Fixed

✅ Added TypeScript as a dev dependency to `shared/package.json`  
✅ Created `vercel.json` to configure the build  
✅ Created `.vercelignore` to exclude backend files  

## Prerequisites

1. A Vercel account (free tier works)
2. Your Neon database URL
3. The backend API deployed somewhere (or use Railway/Render — see below)

## Step 1: Configure Environment Variables in Vercel

Go to your Vercel project → Settings → Environment Variables and add:

| Variable | Value | Notes |
|----------|-------|-------|
| `API_URL` | `https://your-backend-api.railway.app` | Where your NestJS API runs |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | `0x4AAAAAAHMg2i9mMLiHSVRq` | Your Cloudflare Turnstile site key (public) |
| `MEDIA_URL` | (optional) | Public URL of your S3/R2 bucket for images |

**Important:** Do NOT add `SMTP_PASS`, `DATABASE_URL`, or any backend secrets to Vercel. Those go on your backend host.

## Step 2: Deploy

### Option A: From Vercel Dashboard

1. Go to https://vercel.com/new
2. Import your GitHub repository (`firaol-12/event`)
3. **Root Directory:** Leave empty (monorepo detected automatically)
4. **Framework:** Next.js (auto-detected)
5. Click **Deploy**

### Option B: From Command Line

```bash
npm i -g vercel
vercel login
vercel --prod
```

## Step 3: Deploy the Backend

The frontend needs an API. Choose one:

### Option A: Railway (Recommended)

1. Go to https://railway.app
2. New Project → Deploy from GitHub → Select `firaol-12/event`
3. **Root Directory:** `backend`
4. **Build Command:** `npm install && npm run build`
5. **Start Command:** `node dist/main.js`
6. Add environment variables (see below)
7. Railway gives you a URL like `https://event-production-xxxx.up.railway.app`

### Option B: Render

1. Go to https://render.com
2. New Web Service → Connect GitHub → Select `firaol-12/event`
3. **Root Directory:** `backend`
4. **Build Command:** `npm install && npm run build`
5. **Start Command:** `node dist/main.js`
6. Add environment variables (see below)

## Backend Environment Variables

Add these to Railway/Render:

```bash
NODE_ENV=production
PORT=4000
DATABASE_URL=postgresql://user:pass@ep-xxxxx.neon.tech/neondb?sslmode=require
FRONTEND_URL=https://your-frontend.vercel.app
API_PUBLIC_URL=https://your-backend.railway.app

# Required in production
TURNSTILE_SECRET_KEY=0x4AAAAAAHMg2i1ZcF01BinOiUOjmjM4_lk

# Email (Gmail SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=feranegash604@gmail.com
SMTP_PASS=your-gmail-app-password
MAIL_FROM_EMAIL=feranegash604@gmail.com
MAIL_FROM_NAME=Elite Events

# Stripe (use live keys for production)
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Google Sign-in
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=https://your-frontend.vercel.app/api/auth/google/callback

# Storage (Cloudflare R2 recommended for production)
STORAGE_DRIVER=s3
S3_ENDPOINT=https://your-account-id.r2.cloudflarestorage.com
S3_REGION=auto
S3_BUCKET=elite-events-media
S3_PUBLIC_URL=https://media.your-domain.com
AWS_ACCESS_KEY_ID=your-r2-access-key
AWS_SECRET_ACCESS_KEY=your-r2-secret
```

## Step 4: Update API_URL in Vercel

Once your backend is deployed:

1. Copy the backend URL (e.g., `https://event-production-xxxx.up.railway.app`)
2. Go to Vercel → Project Settings → Environment Variables
3. Update `API_URL` to your backend URL
4. Redeploy: Deployments → ⋯ → Redeploy

## Step 5: Set Up Stripe Webhooks (Production)

If using live Stripe keys:

1. Go to https://dashboard.stripe.com/webhooks
2. Add endpoint: `https://your-backend.railway.app/payments/stripe/webhook`
3. Select events: `checkout.session.completed`, `charge.refunded`
4. Copy the signing secret to `STRIPE_WEBHOOK_SECRET` on your backend

## Troubleshooting

### "Cannot find module '@eventsphere/shared'"

The shared package didn't build. This should be fixed now with TypeScript added as a dev dependency.

### "API calls fail with 502/504"

Check that `API_URL` in Vercel points to your deployed backend, not `localhost:4000`.

### Images not loading

If using local storage (`STORAGE_DRIVER=local`), images won't work on Railway/Render because the filesystem is ephemeral. Set up Cloudflare R2 or AWS S3:

```bash
STORAGE_DRIVER=s3
S3_ENDPOINT=https://xxxxx.r2.cloudflarestorage.com
# ... other S3 vars
```

Also add to Vercel:
```bash
MEDIA_URL=https://media.your-domain.com
```

### Emails not sending

Check that `SMTP_USER` and `SMTP_PASS` are set on your backend host (Railway/Render), not Vercel.

## Monorepo Notes

This project is a monorepo with 3 workspaces:
- `frontend/` — Next.js (deployed to Vercel)
- `backend/` — NestJS (deployed to Railway/Render)
- `shared/` — TypeScript types (built automatically)

Vercel only deploys the frontend. The backend needs a separate Node.js host.

## Cost Estimate (Free Tiers)

- **Vercel:** Free (100 GB bandwidth, serverless functions)
- **Railway:** $5/month starter (includes 500 hours, $0.000463/min after)
- **Neon:** Free (3 GB storage, 1 compute hour/day, auto-pauses after 5min)
- **Cloudflare R2:** Free (10 GB storage, 1M requests/month)

**Total for hobby project:** ~$5-10/month

## Production Checklist

Before going live:

- [ ] Switch to paid Neon plan (free tier pauses, bad for production)
- [ ] Use real Stripe keys (`sk_live_...`)
- [ ] Set up Stripe webhooks with the production URL
- [ ] Configure Cloudflare R2 for image storage
- [ ] Add your custom domain in Vercel
- [ ] Enable Vercel Analytics (optional)
- [ ] Set up error monitoring (Sentry, LogRocket, etc.)
- [ ] Run `npm run test:backend` and `npm run test:frontend:e2e` locally first

