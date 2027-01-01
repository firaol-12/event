# Deployment Guide

This project is a monorepo optimized for separate frontend and backend deployments.

## Architecture

```
Elite Events (Monorepo)
├── frontend/     → Vercel (Next.js)
├── backend/      → Railway (NestJS)
└── shared/       → Built automatically, used by both
```

## Quick Deploy

### 1. Deploy Frontend to Vercel

**Automatic (Recommended):**
1. Go to https://vercel.com/new
2. Import `firaol-12/event` from GitHub
3. Vercel auto-detects the monorepo and Next.js
4. Click **Deploy**

**Environment Variables (add in Vercel dashboard):**
```bash
API_URL=https://your-backend.railway.app
NEXT_PUBLIC_TURNSTILE_SITE_KEY=0x4AAAAAAHMg2i9mMLiHSVRq
```

**Build settings** (already configured in `vercel.json`):
- Build Command: `npm run build:frontend`
- Output Directory: `frontend/.next`
- Install Command: `npm install && npm run build -w shared`

### 2. Deploy Backend to Railway

**Automatic (Recommended):**
1. Go to https://railway.app
2. New Project → Deploy from GitHub
3. Select `firaol-12/event`
4. Railway detects `railway.json` and configures automatically

**Environment Variables (add in Railway dashboard):**
```bash
NODE_ENV=production
PORT=4000
DATABASE_URL=postgresql://user:pass@ep-xxxxx.neon.tech/neondb?sslmode=require
FRONTEND_URL=https://your-app.vercel.app
API_PUBLIC_URL=${RAILWAY_PUBLIC_DOMAIN}

TURNSTILE_SECRET_KEY=0x4AAAAAAHMg2i1ZcF01BinOiUOjmjM4_lk

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=feranegash604@gmail.com
SMTP_PASS=your-gmail-app-password
MAIL_FROM_EMAIL=feranegash604@gmail.com
MAIL_FROM_NAME=Elite Events

STRIPE_SECRET_KEY=sk_test_...
GOOGLE_CLIENT_ID=263924620473...
GOOGLE_CLIENT_SECRET=GOCSPX-...

STORAGE_DRIVER=local
DEMO_LOGIN=true
```

### 3. Migrate Database

From your local machine:

```bash
cd backend
NEON_URL="postgresql://..." ./scripts/migrate-to-neon.sh
```

This creates all tables and seeds demo data (events, users, etc.).

### 4. Connect Frontend and Backend

After both are deployed:

**Update Vercel:**
- Add `API_URL` = `https://your-backend.railway.app`
- Redeploy

**Update Railway:**
- Set `FRONTEND_URL` = `https://your-app.vercel.app`
- Redeploy

## How the Monorepo Works

### Local Development
```bash
npm install              # Installs all workspaces + builds shared
npm run dev:frontend     # Next.js on :3000
npm run dev:backend      # NestJS on :4000
```

### Deployment
- **Vercel** runs: `npm install && npm run build:frontend`
  1. Installs all packages
  2. Builds `shared/` first
  3. Builds `frontend/` (imports from `shared/`)

- **Railway** runs: `npm install && npm run build:backend`
  1. Installs all packages
  2. Builds `shared/` first
  3. Builds `backend/` (imports from `shared/`)

Both deployments get the `shared` package because it's in the workspace.

## Configuration Files

| File | Purpose |
|------|---------|
| `vercel.json` | Vercel build config (frontend) |
| `railway.json` | Railway build config (backend) |
| `.vercelignore` | Excludes backend files from Vercel |
| `package.json` (root) | Monorepo scripts |

## Troubleshooting

### "Cannot find module '@eventsphere/shared'"

The shared package wasn't built. Check that:
- `postinstall` script runs: `npm run build -w shared`
- TypeScript is in `shared/package.json` devDependencies

### Backend connection fails

Check:
- `API_URL` in Vercel matches your Railway URL exactly
- `FRONTEND_URL` in Railway matches your Vercel URL exactly
- Both use `https://` (no trailing slash)

### Images not loading

Railway's local storage works but resets on redeploy. For production:
1. Set up Cloudflare R2 (see below)
2. Set `STORAGE_DRIVER=s3` on Railway
3. Add `MEDIA_URL` to Vercel

## Production Checklist

- [ ] Deploy backend to Railway
- [ ] Deploy frontend to Vercel
- [ ] Migrate database to Neon
- [ ] Update `API_URL` on Vercel
- [ ] Update `FRONTEND_URL` on Railway
- [ ] Test: sign in, book ticket, check email
- [ ] Set up Cloudflare R2 for images
- [ ] Add custom domain (optional)
- [ ] Switch to paid Neon plan (free tier pauses)

## Alternative: Deploy Backend to Render

If using Render instead of Railway:

1. New Web Service → Connect GitHub → `firaol-12/event`
2. **Build Command:** `npm install && npm run build:backend`
3. **Start Command:** `node backend/dist/main.js`
4. Add all environment variables from Railway section above

## Cost Estimate

- **Vercel:** Free (hobby plan)
- **Railway:** $5/month (starter plan with 500 hours)
- **Neon:** Free (3GB, auto-pauses) or $20/month (always-on)
- **Cloudflare R2:** Free (10GB storage, 1M requests)

**Total:** $5-25/month depending on database plan
