# Quick Start — Neon + Turnstile Setup

Everything is ready. Follow these steps to complete your setup.

## ✅ Already Configured

- ✅ **Turnstile keys** — Frontend and backend are paired and ready
- ✅ **Gmail SMTP** — Emails work (using feranegash604@gmail.com)
- ✅ **Stripe test keys** — Payments ready for testing
- ✅ **Google Sign-in** — OAuth configured

## 🚀 Complete These Steps

### 1. Add Your Neon Database URL

Open `backend/.env` and replace line 38:

```bash
# Change this:
DATABASE_URL=postgres://eventsphere@127.0.0.1:5433/eventsphere

# To your Neon URL (get it from console.neon.tech):
DATABASE_URL=postgresql://user:pass@ep-xxxxx.region.aws.neon.tech/neondb?sslmode=require
```

### 2. Test the Connection (Optional but Recommended)

```bash
cd backend
NEON_URL="postgresql://..." node scripts/test-neon-connection.mjs
```

This verifies the URL is correct before running migrations.

### 3. Migrate Everything to Neon

```bash
cd backend
NEON_URL="postgresql://..." ./scripts/migrate-to-neon.sh
```

This will:
- Update `DATABASE_URL` in `.env`
- Create all 15+ tables
- Seed 10 demo events with images
- Create 3 test accounts
- Add sample bookings, notifications, etc.

Takes about 10-15 seconds.

### 4. Restart the API

```bash
# Stop the current API
pkill -f "dist/main.js"

# Start it fresh (reads the new DATABASE_URL)
npm run dev:backend
```

Or in one line:
```bash
cd backend && npx nest build && pkill -f "dist/main.js"; node --env-file=.env dist/main.js
```

### 5. Test Everything

Open http://localhost:3000 and:

1. **Browse events** — You should see 10 events with images
2. **Sign in** — Use `hanna@demo.elite-events.dev` / `elite-events-demo1`
3. **Check your tickets** — Hanna has 2 confirmed bookings with QR codes
4. **Try the organizer portal** — Sign in as `abel@demo.elite-events.dev` / `elite-events-demo1`
5. **Admin panel** — Sign in as `admin@demo.elite-events.dev` / `elite-events-demo1`

## 🔍 Verify Turnstile Works

Turnstile protects these actions:
- Registration
- Login
- Password reset
- Newsletter subscription

The keys are already configured in both frontend and backend. When you register a new account or try to sign in, you'll see the Cloudflare challenge.

## 📦 What's in Your Neon Database Now

Run this to see everything that was seeded:

```bash
cd backend
node scripts/show-seed-data.mjs
```

Summary:
- **10 events** across Music, Tech, Cultural, Sports, Business categories
- **3 users** (customer, organizer, admin) — all verified, no email confirmation needed
- **2 organizers** (Ethiopian Music Foundation approved, TechMeetup Addis pending)
- **2 bookings** for Hanna with QR tickets
- **Event images** in `backend/uploads/` (or S3 if you set `STORAGE_DRIVER=s3`)

## 🛠️ Troubleshooting

### "Connection refused"
Your Neon project might be paused (free tier pauses after 5 minutes). Open the Neon console to wake it up.

### "Cannot find module 'pg'"
```bash
cd backend && npm install
```

### Emails not sending
Check that `SMTP_USER` and `SMTP_PASS` are filled in `backend/.env`. Test with:
```bash
cd backend
node --env-file=.env scripts/send-test-email.mjs feranegash604@gmail.com
```

### Images not showing
Images are stored locally in `backend/uploads/`. For production, set up Cloudflare R2 or S3.

## 📚 Full Documentation

- **Neon migration details**: `NEON_MIGRATION.md`
- **API setup and tests**: `README.md`
- **Environment variables**: `backend/.env.example`

## Next Steps

Once everything works on Neon:

1. Stop the local PostgreSQL (you don't need it anymore)
2. Deploy to production (Vercel, Railway, etc.)
3. Switch to a paid Neon plan (free tier has limits)
4. Set up real Stripe keys for live payments
5. Configure Cloudflare R2 for image storage

---

**Need help?** Check the logs:
- Backend API: `tail -f /tmp/api.log`
- Frontend: `tail -f /tmp/web.log`
