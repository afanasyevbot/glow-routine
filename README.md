# Glow Routine

A PWA for tracking daily skincare routines — AM/PM checklists, supplement reminders, streaks, journal photos, and an AI advisor.

## Stack

- **Next.js 15** (App Router) — `/src/app`
- **Supabase** — auth, Postgres, storage
- **Tailwind CSS** — `/src/components/ui` for primitives
- **Anthropic** — chat advisor (`/api/chat`)
- **Web Push** — daily reminders, cron-triggered via GitHub Actions
- **Vitest + Playwright** — unit + E2E tests
- **Sentry + PostHog** — error tracking + analytics
- **Serwist** — service worker / PWA

## Setup

```bash
cp .env.local.example .env.local   # fill in keys
npm install
npm run dev
```

Open http://localhost:3000.

Generate VAPID keys for push notifications once:

```bash
npx web-push generate-vapid-keys
```

## Architecture

```
src/
  app/              Next.js routes (pages + API)
    routine/        AM/PM/supplement checklist tabs
    journal/        photo timeline
    chat/           AI advisor
    streaks/        history + week dots
    api/
      notifications/send    cron → web-push fan-out
      chat                  Anthropic streaming
      account/{export,delete}
  components/       shared UI (mostly client)
  lib/
    db/             Supabase queries (routines, checkins, replenishment, etc.)
    supabase/       client + server + middleware factories
    env.ts          required server env validation
  __tests__/        Vitest + Playwright
supabase/
  migrations/       SQL migrations (timestamped)
```

## Notifications

The cron endpoint at `/api/notifications/send` is hit by a GitHub Action every 10 minutes. It:

1. Pulls all `push_subscriptions` + their `profiles` in two queries.
2. For each user, checks if "now" in their timezone is within 10 min after their AM or PM reminder time (or a +2hr nudge window if items remain unchecked).
3. Sends a push and updates `consecutive_failures` / `last_failed_at` for retry hygiene.
4. Drops subscriptions on 410/404 immediately, or after 3 soft failures.

Cron secret is required via `Authorization: Bearer $CRON_SECRET`.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | local dev server |
| `npm run build` | production build |
| `npm run typecheck` | TS strict check |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit tests |
| `npm run test:e2e` | Playwright |

## Deployment

Deploys to Vercel. Environment variables live in the Vercel project settings — keep `.env.local.example` in sync when adding new ones.
