# World Cup 2026 Sweepstakes ⚽

A no-account, no-backend web app for running an office **sweepstake** on the 2026
FIFA World Cup. Add everyone playing, draw the 48 teams between them, and watch a
live leaderboard update as results come in. Everything is stored in your browser's
`localStorage` — there's nothing to sign up for and no server to run.

**Live at [gausie.github.io/sweepstakes](https://gausie.github.io/sweepstakes/).**

- **TypeScript + React + React Router v7** in SPA mode (`ssr: false`) — deploys as
  static files anywhere.
- **Results** come from the public-domain
  [`openfootball/worldcup.json`](https://github.com/openfootball/worldcup.json)
  feed (raw JSON, fetched client-side — it's CORS-enabled and updated live).
- **Teams** (the 48 entrants, with emoji flags) are a hardcoded constant in
  `app/data/teams.ts`, so the only runtime fetch is match results.
- **Two scoring styles**, chosen in the UI:
  - **Cumulative** — a team banks points for every knockout round it advances
    through.
  - **Furthest round** — a team scores only the value of the furthest round it
    reaches.
- Plus a "still alive / drew the champion" view alongside the points.

## How it works

1. **Setup** (`/setup`) — add players, pick a scoring style, and run the draw.
   All 48 teams are shuffled with a seeded RNG and dealt round-robin so everyone
   gets as even a split as possible.
2. **Leaderboard** (`/`) — players ranked by points, with how many of their teams
   are still in the tournament and a 👑 for whoever drew the champions.
3. **Player view** (`/participant/:id`) — each of a player's teams, their status,
   points, and next match.

Results are fetched once and cached; hit **Refresh** (in the footer) to pull the
latest scores. If the feed ever lags, organisers can correct individual matches
via the override mechanism in `app/data/worldcup-api.ts` (`applyOverrides`).

## Architecture

Three concerns stay strictly separated:

| Layer | Path | Responsibility |
|-------|------|----------------|
| Data  | `app/data/` | The **only** place that knows the external feed's shape; resolves openfootball's name-keyed matches against the hardcoded team list and normalizes them into domain types. |
| Domain | `app/domain/` | Pure, framework-free, fully unit-tested draw + scoring logic. |
| Storage | `app/storage/` | Versioned `localStorage` persistence + the app-state React context. |
| UI | `app/routes/`, `app/components/` | Routes and presentational components. |

## Develop

```bash
pnpm install
pnpm dev          # http://localhost:5173
```

## Test & typecheck

```bash
pnpm test         # vitest (watch)
pnpm test:run     # vitest (once)
pnpm typecheck
```

The draw, scoring, and data-normalization logic are covered by unit tests, plus an
integration test for the full load → draw → leaderboard flow.

## Build & deploy

```bash
pnpm build        # outputs static files to build/client/
pnpm preview      # preview the production build locally
```

`build/client/` is a plain static bundle — deploy it to Netlify, GitHub Pages,
Cloudflare Pages, or any static host. (The generated `Dockerfile` targets a Node
server and isn't needed for this SPA.)
