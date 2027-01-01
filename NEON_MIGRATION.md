# Migrating to Neon Database

This guide walks you through moving from the local PostgreSQL to your Neon cloud database.

## What's Already Done ✓

- ✅ Cloudflare Turnstile keys configured (frontend + backend)
- ✅ Gmail SMTP configured for emails
- ✅ Migration script created

## Step 1: Get Your Neon Connection String

1. Go to your [Neon Console](https://console.neon.tech)
2. Select your project
3. Click **Connection Details**
4. Copy the **Pooled connection** string (it has `?sslmode=require` at the end)
5. It should look like:
   ```
   postgresql://username:password@ep-xxxxx.region.aws.neon.tech/neondb?sslmode=require
   ```

## Step 2: Run the Migration

From the project root:

```bash
cd backend
NEON_URL="postgresql://your-user:your-pass@ep-xxxxx.region.aws.neon.tech/neondb?sslmode=require" ./scripts/migrate-to-neon.sh
```

This will:
- Update `DATABASE_URL` in `backend/.env` (backs up the old one as `.env.backup`)
- Create all tables in your Neon database
- Seed demo data: events, organizers, and test accounts

## Step 3: Restart the API

```bash
cd backend
npx nest build
pkill -f "dist/main.js"
node --env-file=.env dist/main.js
```

Or simply:
```bash
npm run dev:backend
```

## Step 4: Verify

Open http://localhost:3000 and you should see:
- All demo events with their images
- Sign in with: `hanna@demo.elite-events.dev` / `elite-events-demo1`

## What Gets Migrated

### Events
- **Addis Jazz Night** — Jan 16, 2027 at Fendika Cultural Center
- **DevFest Addis 2027** — Feb 22, 2027 at Skylight Hotel
- **Enkutatash Music Festival** — Sep 11, 2027 at Meskel Square
- **Timkat in Gondar** — Jan 19, 2027 at Gondar
- **Irreecha 2027** — Oct 3, 2027 at Hora Finfinne
- Plus 5 more demo events

All events include:
- Images (stored in `backend/uploads/` or S3 if configured)
- Ticket tiers with prices
- Age restrictions
- Categories and tags

### Users
- **Customer**: hanna@demo.elite-events.dev
- **Organizer**: abel@demo.elite-events.dev (Ethiopian Music Foundation)
- **Admin**: admin@demo.elite-events.dev

All passwords: `elite-events-demo1`

### Additional Data
- Organizer profiles with bios and social links
- Sample bookings and tickets
- Newsletter subscribers
- Notifications

## Rollback

If anything goes wrong:

```bash
cd backend
cp .env.backup .env
# Restart the API to reconnect to local PostgreSQL
npm run dev:backend
```

## Troubleshooting

### "Connection refused" or "ECONNREFUSED"
Your Neon URL might be wrong. Check:
- Username, password and host are correct
- The URL ends with `?sslmode=require`
- Your Neon project is not paused (it auto-pauses after 5 minutes of inactivity on the free plan)

### "Migrations failed"
Run manually:
```bash
cd backend
DATABASE_URL="your-neon-url" npm run db:migrate
```

### "Seed failed"
The migrations worked but seeding failed. Check:
```bash
DATABASE_URL="your-neon-url" npm run db:seed
```

### Images not showing
If you're using local storage (`STORAGE_DRIVER=local` in `.env`), images are in `backend/uploads/`. For production, set up S3 or Cloudflare R2.

## After Migration

Once you verify everything works on Neon:

1. **Stop the local PostgreSQL** (it's no longer needed):
   ```bash
   # The cluster files are in backend/postgres-data/ — you can delete them once you're sure
   ```

2. **Update your README** if you want to document the Neon setup for teammates.

3. **Set up backups** in the Neon dashboard (automatic on paid plans).

## Production Checklist

Before deploying to production with Neon:

- [ ] Use a paid Neon plan (free tier pauses after 5 minutes of inactivity)
- [ ] Enable connection pooling (already in the URL if you copied the pooled connection string)
- [ ] Set `NODE_ENV=production` in your deployed backend
- [ ] Add real Stripe keys (currently using test keys)
- [ ] Add real Turnstile secret (currently using a real one, verify it matches the site key)
- [ ] Configure SMTP for production emails (already set up with Gmail)
- [ ] Set up Cloudflare R2 or S3 for images (`STORAGE_DRIVER=s3` in `.env`)
