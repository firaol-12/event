# Elite Events

Event booking platform: discover events, book and pay (test mode), check guests in with QR codes, and get help from an assistant. Each organizer has a private portal; an admin approves organizers.

## Structure

```
frontend/   Next.js 16 + TypeScript + Tailwind CSS 4
backend/    NestJS 12 API + Drizzle ORM + PostgreSQL
shared/     types and zod schemas used by both
docs/       diagrams
```

The browser only talks to the frontend. Next.js proxies `/api/*` to the API (`API_URL`), so the session cookie stays first-party.

## Run it locally

Requirements: Node.js 22+ and PostgreSQL 14+.

```bash
npm install                                   # also builds shared/
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local

npm run db:start        # optional: private PostgreSQL on port 5433 (or set DATABASE_URL to your own)
npm run db:migrate      # create the tables
npm run db:seed         # demo data (wipes the database)

npm run dev:backend     # API on http://localhost:4000
npm run dev:frontend    # app on http://localhost:3000
```

Production build: `npm run build`. Lint: `npm run lint`. API tests (needs the `eventsphere_test` database): `npm run test:backend`. Frontend unit tests: `npm run test:frontend`. Browser tests on laptop and phone sizes (with the site, API and seeded database running): `npm run test:frontend:e2e`.

## Demo accounts

With `DEMO_LOGIN=true`, the login page has one-click **Customer**, **Organizer** and **Admin** buttons. You can also sign in with `hanna@demo.elite-events.dev`, `abel@demo.elite-events.dev` or `admin@demo.elite-events.dev` and the password `elite-events-demo1`.

## API

| Area | Endpoints |
| --- | --- |
| Auth | `GET /auth/google`, `GET /auth/google/callback`, `POST /auth/register`, `/auth/verify-email`, `/auth/resend-verification`, `/auth/login`, `/auth/demo-login`, `/auth/logout`, `GET /auth/me` |
| Public | `GET /events`, `/events/:id`, `/events/:id/reviews`, `/organizers`, `/organizers/:id`, `GET /health` |
| Customer | `GET/POST /bookings`, `GET /bookings/:id`, `POST /bookings/:id/checkout`, `POST /bookings/:id/cancel`, `POST /events/:id/reviews` |
| Payments | `POST /payments/stripe/webhook`, `POST /bookings/:id/sync` (checks the Stripe session when the buyer returns) |
| Organizer | `GET /organizer/overview`, `POST /organizer/events` (multipart), `POST /organizer/events/:id/publish`, `POST /organizer/check-in`, `GET /organizer/tickets/recent` |
| Admin | `GET /admin/overview`, `PATCH /admin/organizers/:id` |
| Assistant | `POST /assistant` |

## How the important parts work

- **Sessions**: a random token in an `httpOnly`, `SameSite=Lax` cookie. Only its SHA-256 is stored. Passwords use scrypt.
- **Google sign-in**: OpenID Connect code flow with PKCE, a `state` cookie against login CSRF and a nonce. The ID token is checked against Google's keys, issuer and audience. A Google account links to an existing account with the same email; if that account was never verified, its password is removed first, so nobody can claim an address before its owner. Setup: create an OAuth client (Web application) in Google Cloud, add `http://localhost:3000/api/auth/google/callback` as a redirect URI, and put `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `backend/.env`.
- **Email verification**: required before login. Emails go through Brevo; without `BREVO_API_KEY` they are printed to the API log, and in development the verify link is shown on the page.
- **Turnstile**: every login and registration token is verified with Cloudflare siteverify. Without a secret, development uses Cloudflare's test secret; production refuses to start without a real one.
- **Seat holds**: `POST /bookings` locks the event row (`SELECT … FOR UPDATE`) and holds seats for 10 minutes, so two buyers can never take the last seat. A job releases expired holds every 30 seconds.
- **Payments**: payments go through Stripe Checkout. A booking is confirmed only by the Stripe webhook (signature checked) or by asking Stripe's API about the session when the buyer returns, never by the redirect alone. The amount must match the booking, webhook events are processed once, and a payment that arrives after the hold expired is refunded when the seats are gone. Without `STRIPE_SECRET_KEY`, development uses a built-in test checkout that goes through the same confirmation code.
- **Organizer isolation**: every organizer query is filtered by the organizer the signed-in user owns. Check-in can't find another organizer's tickets. Pending organizers can save drafts but not publish.
- **CSRF**: `SameSite=Lax` cookies plus an `Origin` check on every state-changing request (webhooks excepted).
- **Uploads**: images up to 8 MB; the type is checked from the file bytes, not the browser's MIME type. Files go through `@nestjs/storage`: in development to `backend/uploads/`, and with `STORAGE_DRIVER=s3` to an S3-compatible bucket such as Cloudflare R2 (`S3_ENDPOINT`, `S3_BUCKET`, `S3_PUBLIC_URL`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`). Set `MEDIA_URL` to the bucket's public domain in the frontend so Next.js can load those images.
- **Assistant**: tools run on the server as the signed-in user. With `GEMINI_API_KEY` Gemini picks the tool; otherwise keyword rules do. Cancelling always needs the user's confirmation in the chat.
- **Newsletter**: the footer sign-up is double opt-in. The address is saved as pending and only counts after the emailed link is opened; every email has a one-click unsubscribe link. The form answers the same for known and unknown addresses, and won't resend a confirmation within 10 minutes. With `BREVO_NEWSLETTER_LIST_ID`, confirmed subscribers are added to that Brevo contact list (and removed when they unsubscribe), so campaigns can be sent from Brevo.
- **Cookies**: a consent banner asks once (again after 6 months, or from "Cookie settings" in the footer). Necessary cookies are always on: the session, the Google sign-in check, Cloudflare Turnstile and the choice itself (`ee_consent`). Preferences (language, theme, assistant chat history) are stored only with consent and deleted when it is withdrawn. There are no advertising or tracking cookies.
- **Rate limits**: 300 requests a minute per IP, tighter on auth, bookings and the assistant.

## Credits

Photos: Unsplash.
