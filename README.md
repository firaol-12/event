# EventSphere

Event booking platform: discover events, explore the venue in 360°, book and pay (test mode), and get help from an AI assistant. Each organizer has a private portal.

> Status: **frontend done** (runs on demo data in the browser). The NestJS API, database and integrations come next.

## Structure

```
frontend/          Next.js 16 + TypeScript + Tailwind CSS 4
backend/           NestJS API (next step)
shared/           shared types and zod validation (used by web, later by api)
docs/              diagrams
```

## Run the frontend

```bash
npm install
cp frontend/.env.example frontend/.env.local   # optional
npm run dev:frontend                                 # http://localhost:3000
```

Production build: `npm run build:frontend`. Lint: `npm run lint`.

## Demo accounts

On `/login`, use the **Customer**, **Organizer** or **Admin** buttons. All data is fake and stored in your browser's localStorage until the API exists.

## What's in the frontend

| Page | What it does |
| --- | --- |
| `/` | Hero with live booking activity, search bar, animated "5,000+ events" wall, trending masonry feed |
| `/events` | Search, filters (category, city, date, price, age), sort, grid or map view (Leaflet + OpenStreetMap) |
| `/events/[id]` | Pinterest-style closeup with moving poster, details, seats left, reviews. Tap the organizer's round avatar to open their profile with past and upcoming events. 360° venue tour with hotspots (Photo Sphere Viewer) |
| `/events/[id]/book` | Quantity, 10-minute seat hold with countdown, Stripe or Chapa (test) choice, free events skip payment |
| `/tickets` | QR tickets, cancel with confirmation |
| `/organizers`, `/organizers/[id]` | Organizer list and profile |
| `/login`, `/register`, `/verify-email` | Forms with zod validation and the Cloudflare Turnstile widget |
| `/dashboard` | Organizer portal: stats, sales chart, events, create event form, QR check-in (camera or manual) |
| `/admin` | Approve, reject or suspend organizers |
| Chat button | Assistant UI with a local mock of the planned tools (search, my bookings, cancel with confirmation, support request) |

Light and dark mode follow the system setting and can be toggled in the navbar.

## Where the backend plugs in

Every place that will call the API is marked with `TODO(phase N API)` or lives in `frontend/src/lib/store.ts` (`actions.*`). Security rules that must be enforced on the server, not in the browser:

- Turnstile tokens are verified with Cloudflare siteverify
- Bookings are confirmed by the Stripe/Chapa webhook, never by the redirect page
- Organizer data is filtered by `organizer_id` and row-level security
- The AI agent gets the user id from the session

## Credits

360° panoramas: Poly Haven (CC0), see `frontend/public/panoramas/CREDITS.md`. Photos: Unsplash.
