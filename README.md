# Elite Events

Event booking platform for Ethiopia — discover events, book tickets, and check in with QR codes.

## Project Structure

elite-events/
├── frontend/          Next.js 16 + React 19 (Deploy to Vercel)
├── backend/           NestJS 12 + PostgreSQL (Deploy to Railway)
└── docs/              Architecture diagrams

Frontend and backend are completely independent — each has its own package.json.

## Quick Deploy

### Vercel (Frontend)
1. Import from GitHub → Set root directory to `frontend`
2. Add env: `API_URL` and `NEXT_PUBLIC_TURNSTILE_SITE_KEY`

### Railway (Backend)  
1. Import from GitHub → Set root directory to `backend`
2. Add all env vars from `backend/.env.example`

Full guide: DEPLOY.md
