# Revision Product

Active-recall study app: paste full study material → exhaustive AI-generated
flashcards (SM-2 spaced repetition) + varied practice exercises (MCQs and
calculation drills with workings-table skeletons). Installable PWA, synced
across devices.

Extracted as a product foundation from a personal CIMA revision app
(July 2026). This repo is fully standalone: it shares no history, database,
or deployment with the original.

## Stack

- **Frontend:** Vite + React (no JSX — `React.createElement` style), single-page app in `src/`
- **Data/auth:** Supabase (Postgres + RLS, magic-link email login) — schema in `supabase/schema.sql`
- **AI generation:** Anthropic API via `api/generate.js` (Vercel serverless proxy; the key stays server-side)
- **Hosting:** Vercel (static build + the one serverless function)

## Setup

1. **Supabase:** create a project, open the SQL Editor, run `supabase/schema.sql` in full.
2. **Local env:** `cp .env.example .env`, fill in the project URL and publishable key.
3. **Auth redirect:** Supabase → Authentication → URL Configuration: set the Site URL to your deployment URL and add local-dev origins (e.g. `http://localhost:5173/**`) to Redirect URLs.
4. **Run:** `npm install && npm run dev`
5. **Deploy:** import the repo into a Vercel project; set `VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY`, and `ANTHROPIC_API_KEY` in the project env vars.

## Known product gaps (inherited from the personal app)

- Every user's generation runs on the server's single `ANTHROPIC_API_KEY` — no quotas, metering, or billing.
- Online-only: no service worker, so reviews need a connection.
- No onboarding/empty-state flow for a brand-new account beyond a bare sidebar.
- Single-tenant assumptions in UX (no sharing, no content marketplace, one deck universe per account).
