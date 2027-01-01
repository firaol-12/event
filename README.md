<div align="center">

<img src="frontend/public/brand/logo.png" alt="Elite Events logo" width="120" />

# Elite Events

**Discover events across Ethiopia, book your seat in a minute, and check in with a QR code.**

A full-stack event booking platform with organizer portals, card payments through Stripe, an AI assistant, and a multilingual interface.

![Next.js](https://img.shields.io/badge/Next.js_16-000?logo=nextdotjs&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS_12-e0234e?logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06b6d4?logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL_18-4169e1?logo=postgresql&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-635bff?logo=stripe&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-7c5cff?logo=pwa&logoColor=white)

</div>

---

## What it does

Elite Events lets anyone in Ethiopia discover and book tickets for concerts, festivals, meetups and more. Organizers get a private portal to publish events, track sales and check guests in with a QR scanner. An admin approves organizers before they can go live.

- 🎟 **Browse and book** — filter by city, date, category, price and age; pay by card with Stripe; get a QR ticket by email.
- 📱 **Check in at the door** — organizers scan any ticket's QR code from their phone.
- 🎛 **Organizer portal** — create and edit events, upload posters (AI can read them), cancel events with automatic refunds, manage your profile.
- 🔔 **Notifications** — real-time bell in the navbar; reminders 24 hours before each event.
- 💬 **AI assistant** — finds events and manages bookings by chat; powered by Gemini when a key is set.
- 🌍 **Multilingual** — English, Amharic (አማርኛ) and Afaan Oromoo, with a language switcher.
- 📲 **Installable (PWA)** — add to your home screen on Android or iOS; offline page included.
- 🍪 **Cookie consent** — GDPR-style banner; preferences stored only with permission.
- 📧 **Newsletter** — double opt-in footer sign-up with one-click unsubscribe.

---

## Screenshots

> Light and dark mode, phone and laptop.

| Home (laptop, light) | Home (phone, dark) |
|:---:|:---:|
| *(see the site at localhost:3000)* | |

| Phone menu (signed in) | Phone menu (signed out) |
|:---:|:---:|
| All links, account, notifications, language and theme | Browse, sign in/up, language and theme |

---

## Project structure

```
frontend/   Next.js 16 + React 19 + TypeScript + Tailwind CSS 4
backend/    NestJS 12 + Drizzle ORM + PostgreSQL 18
shared/     types and Zod schemas used by both sides
```

The browser only ever talks to the frontend. Next.js proxies `/api/*` to the NestJS API (`API_URL`), so the session cookie stays first-party and the API is never exposed directly.

---

## Getting started

### Requirements

- **Node.js 22+**
- **PostgreSQL 14+** (the project ships a script to run a private PostgreSQL 18 cluster with no system install needed — see step 3)

### 1 — Install dependencies

```bash
git clone https://github.com/firaol-12/event.git
cd event
npm install        # installs frontend, backend, shared and builds shared/
```

### 2 — Create the environment files

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Open `backend/.env` in any editor. The defaults let you run everything locally without any external keys. Add real keys whenever you are ready (see the [Environment variables](#environment-variables) table below).

### 3 — Start the database

The easiest option is the bundled private PostgreSQL cluster (no system install needed):

```bash
npm run db:start   # starts PostgreSQL 18 on 127.0.0.1:5433
```

Or point `DATABASE_URL` in `backend/.env` at any PostgreSQL 14+ server you already have.

### 4 — Create the tables and load demo data

```bash
npm run db:migrate   # creates all tables
npm run db:seed      # loads events, organizers and demo accounts (wipes existing data)
```

### 5 — Start the servers

Open **two terminals**:

```bash
# Terminal 1 — NestJS API (http://localhost:4000)
npm run dev:backend

# Terminal 2 — Next.js app (http://localhost:3000)
npm run dev:frontend
```

Open **http://localhost:3000** in your browser. The site is live.

---

## Demo accounts

The seed script creates these accounts. Use them to test every role without registering.

| Role | Email | Password |
|------|-------|----------|
| Customer | `hanna@demo.elite-events.dev` | `elite-events-demo1` |
| Organizer | `abel@demo.elite-events.dev` | `elite-events-demo1` |
| Admin | `admin@demo.elite-events.dev` | `elite-events-demo1` |

The login page also has one-click **Customer / Organizer / Admin** demo buttons when `DEMO_LOGIN=true`.

---

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `FRONTEND_URL` | yes | Where Next.js runs (default `http://localhost:3000`) |
| `DEMO_LOGIN` | — | `true` to enable the demo account buttons |
| `SMTP_HOST` | — | SMTP host (default `smtp.gmail.com`) |
| `SMTP_PORT` | — | SMTP port (default `587`) |
| `SMTP_USER` | — | Gmail address used to send email — must match `MAIL_FROM_EMAIL` |
| `SMTP_PASS` | — | Gmail **App Password** (16 chars, not your Google password) |
| `MAIL_FROM_EMAIL` | — | Sender address shown on every email — must equal `SMTP_USER` when SMTP is set |
| `MAIL_FROM_NAME` | — | Sender name (default `Elite Events`) |
| `STRIPE_SECRET_KEY` | — | Stripe secret key (`sk_…`). Without it, a built-in test checkout is used |
| `STRIPE_WEBHOOK_SECRET` | — | Stripe webhook signing secret (`whsec_…`) |
| `GOOGLE_CLIENT_ID` | — | Google OAuth client id for Sign in with Google |
| `GOOGLE_CLIENT_SECRET` | — | Google OAuth client secret |
| `TURNSTILE_SECRET_KEY` | — | Cloudflare Turnstile secret. Without it, the test secret is used in development |
| `GEMINI_API_KEY` | — | Gemini API key. Without it, the assistant uses built-in keyword rules |
| `GEMINI_MODEL` | — | Model name (default `gemini-2.5-flash`) |
| `STORAGE_DRIVER` | — | `local` (default, files saved in `uploads/`) or `s3` for S3/R2 |
| `S3_ENDPOINT` | with `s3` | e.g. `https://<account>.r2.cloudflarestorage.com` |
| `S3_BUCKET` | with `s3` | Bucket name |
| `S3_PUBLIC_URL` | with `s3` | Public CDN URL of the bucket |
| `AWS_ACCESS_KEY_ID` | with `s3` | R2 or AWS access key id |
| `AWS_SECRET_ACCESS_KEY` | with `s3` | R2 or AWS secret |

### Frontend (`frontend/.env.local`)

| Variable | Required | Description |
|----------|----------|-------------|
| `API_URL` | yes | Internal address of the NestJS API (default `http://localhost:4000`) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | — | Cloudflare Turnstile site key. Without it, the test key is used |
| `MEDIA_URL` | — | Public domain of your S3/R2 bucket — lets Next.js load those images |

---

## Running the tests

```bash
# 32 backend end-to-end tests (needs the database running)
npm run test:backend

# 13 frontend unit tests (no server needed)
npm run test:frontend

# 22 browser tests on phone and laptop (needs both servers + the database running)
npm run test:frontend:e2e
```

---

## API reference

All endpoints are under the NestJS API at `http://localhost:4000` (reached through the proxy at `localhost:3000/api/*`).

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/register` | public | Create an account (sends a verification email) |
| POST | `/auth/login` | public | Sign in, returns a session cookie |
| POST | `/auth/logout` | session | Sign out |
| GET | `/auth/me` | public | Current user (null when signed out) |
| POST | `/auth/forgot-password` | public | Send a password-reset link |
| POST | `/auth/reset-password` | public | Set a new password from the emailed token |
| PATCH | `/account` | session | Update name |
| POST | `/account/password` | session | Change password |
| POST | `/account/email` | session | Request an email address change |
| POST | `/account/email/confirm` | public | Confirm the new email from the link |
| POST | `/account/delete` | session | Delete the account |
| GET | `/events` | public | List published events (filter by city, category, etc.) |
| GET | `/events/:id` | public | One event with full details |
| GET | `/organizers` | public | List approved organizers |
| GET | `/organizers/:id` | public | One organizer |
| GET | `/organizers/:id/follow` | public | Follow state for the signed-in user |
| PUT | `/organizers/:id/follow` | session | Follow an organizer |
| DELETE | `/organizers/:id/follow` | session | Unfollow |
| POST | `/organizers/:id/messages` | session | Send a message to an organizer |
| POST | `/bookings` | session | Hold seats for 10 minutes |
| GET | `/bookings` | session | List my bookings |
| GET | `/bookings/:id` | session | One booking |
| POST | `/bookings/:id/checkout` | session | Start Stripe checkout |
| POST | `/bookings/:id/sync` | session | Confirm after returning from Stripe |
| POST | `/bookings/:id/cancel` | session | Cancel a booking |
| POST | `/payments/stripe/webhook` | public | Stripe webhook (signature checked) |
| GET | `/notifications` | session | My notifications (unread count + list) |
| POST | `/notifications/read` | session | Mark all as read |
| POST | `/notifications/:id/read` | session | Mark one as read |
| GET | `/organizer/overview` | organizer | Dashboard stats and event list |
| POST | `/organizer/events` | organizer | Create an event (multipart) |
| GET | `/organizer/events/:id` | organizer | Get one event for editing |
| PATCH | `/organizer/events/:id` | organizer | Edit an event |
| POST | `/organizer/events/:id/publish` | organizer | Publish a draft |
| POST | `/organizer/events/:id/cancel` | organizer | Cancel and refund |
| PATCH | `/organizer/profile` | organizer | Edit organizer profile + images |
| GET | `/organizer/poster/status` | organizer | Whether Gemini poster reading is on |
| POST | `/organizer/poster/read` | organizer | Read event details from a poster image |
| POST | `/organizer/check-in` | organizer | Check in a ticket by QR token |
| GET | `/organizer/messages` | organizer | Inbox (messages from the public page) |
| POST | `/organizer/messages/:id/read` | organizer | Mark a message as read |
| GET | `/admin/overview` | admin | Platform stats + organizer list |
| PATCH | `/admin/organizers/:id` | admin | Approve or reject an organizer |
| GET | `/admin/users` | admin | Search users |
| PATCH | `/admin/users/:id` | admin | Suspend, restore or change admin rights |
| GET | `/admin/support` | admin | Support request inbox |
| PATCH | `/admin/support/:id` | admin | Mark a support request resolved |
| POST | `/newsletter/subscribe` | public | Start a double opt-in subscription |
| POST | `/newsletter/confirm` | public | Confirm from the emailed link |
| POST | `/newsletter/unsubscribe` | public | One-click unsubscribe |
| POST | `/assistant` | public | Chat with the AI assistant |

---

## How the important parts work

- **Sessions** — a random token in an `httpOnly`, `SameSite=Lax` cookie. Only its SHA-256 is stored in the database. Passwords use scrypt.
- **Google sign in** — OpenID Connect with PKCE, a `state` cookie against CSRF and a nonce. The ID token is verified against Google's public keys.
- **Email verification** — required before login. Without `SMTP_USER`/`SMTP_PASS` the link is printed to the API log and shown on the page in development.
- **Seat holds** — `POST /bookings` locks the event row with `SELECT … FOR UPDATE` and holds seats for 10 minutes. A background job releases expired holds every 30 seconds.
- **Payments** — Stripe Checkout. A booking is confirmed only by the Stripe webhook (signature verified) or by asking Stripe directly when the buyer returns, never by the redirect alone. The amount must match the booking. Without `STRIPE_SECRET_KEY`, a built-in test checkout confirms through the same code path.
- **Reminders** — an email and an in-app notification about 24 hours before each event, sent once per booking by a background job every 15 minutes.
- **Notifications** — stored in the database; the navbar bell polls every 45 seconds while the tab is visible.
- **Uploads** — images are checked by their magic bytes (not the browser's MIME type). Files go to a local folder in development and to S3 or Cloudflare R2 with `STORAGE_DRIVER=s3`.
- **Read poster** — Gemini vision fills in the event form from a poster image. Falls back gracefully without `GEMINI_API_KEY`.
- **AI assistant** — with `GEMINI_API_KEY`, Gemini picks from search, bookings and cancel tools. Without a key, keyword rules handle the same tasks. Cancellation always needs the user's confirmation in the chat.
- **Newsletter** — double opt-in: an address is only subscribed after the emailed link is opened. Every email carries a permanent one-click unsubscribe link. Confirmed subscribers sync to a Brevo contact list when `BREVO_NEWSLETTER_LIST_ID` is set.
- **Cookie consent** — necessary cookies (session, Google sign-in, Cloudflare Turnstile, the consent choice itself) are always on. Preferences (language, theme, chat history) are stored only with permission and deleted when consent is withdrawn.
- **CSRF** — `SameSite=Lax` cookies plus an `Origin` header check on every state-changing request (webhooks excluded).
- **Rate limits** — 300 requests per minute per IP, tighter on auth, bookings and the assistant.

---

## PWA — install as an app

Elite Events is a Progressive Web App. Add it to your home screen and open it without the browser bar.

| Device | How to install |
|--------|---------------|
| Android / Chrome / Edge desktop | An **Install** banner appears at the bottom of the screen after the cookie banner is answered. Tap **Install**. |
| iPhone / iPad (Safari) | The banner shows manual steps: tap the **Share** button, then **Add to Home Screen**. |

The banner appears about 1.2 seconds after the cookie consent is answered (so both don't show at once), and never appears again once you dismiss it or install the app. Without a connection, you see the offline page instead of a browser error.

---

## Built with

| Layer | Stack |
|-------|-------|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, Motion (Framer), Lucide icons |
| Backend | NestJS 12, Drizzle ORM, `@nestjs/storage` (S3/R2), `@nestjs/schedule`, `qrcode` |
| Database | PostgreSQL 18 (private cluster in development, any PG 14+ in production) |
| Payments | Stripe Checkout, webhook verification |
| Email | Nodemailer + Gmail SMTP |
| AI | Google Gemini REST API (assistant + poster reading) |
| Auth | Sessions + Google OpenID Connect with PKCE |
| Security | Cloudflare Turnstile, `helmet`, `SameSite=Lax`, Origin check |
| PWA | Web app manifest, service worker, maskable icons |
| Tests | Vitest (unit + e2e), Playwright (browser, phone + laptop) |

---

## License

Portfolio project — not for production use without replacing the demo keys and the seed data.
