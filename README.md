# STELLUN

Independent learning platform for astronomy, aviation, aerospace, and STEM. Live orbital data, launches, sky conditions, academy tools, and a client-side 2D flow lab.

**Site:** https://stellun.space

STELLUN is not affiliated with NASA, NOAA, ESA, or any space agency. Data comes from named public sources or documented calculations.

## Stack

| Layer | Technology |
|-------|------------|
| App | TanStack Start (Vite) + React + TypeScript |
| Deploy | Cloudflare Workers |
| Auth / DB | Supabase (Postgres, Auth, Storage, RLS) |
| Jobs | GitHub Actions (feed refresh, ISS, catalog, LL2) |
| Styles | Modular CSS under `src/styles/`; app entry `src/styles/index.css` |

## Quick start

```bash
bun install
bun run dev
```

```bash
bun run build
bun run lint
```

Environment variables: see `docs/ENV.md`. Never commit secrets.

## Repository layout

```text
src/
  routes/           # TanStack file routes (pages + API)
  components/       # UI by product area
  lib/
    rpc/            # createServerFn RPC modules
    client/         # Browser helpers
    domain/         # Missions, satellites, astronomy
    academy/        # Study desk, plans, books, quiz
    data/           # Glossary, essays, research library
    flow/           # Virtual 2D wind tunnel
    pdf/            # PDF reader helpers
    *.server.ts     # Server-only cache, feed, catalog, mail helpers
  integrations/     # Supabase client and auth middleware
  styles/           # Current global CSS entry and preserved cascade
  assets/
docs/               # Architecture, feeds, env, auth, handover
.github/workflows/  # Scheduled jobs
supabase/           # SQL migrations (live DB story)
public/             # Static assets
```

## Data flow

1. GitHub Actions call protected refresh endpoints on a schedule.
2. Workers write Supabase (cache / catalog / launches).
3. The site reads Supabase for display. Browsers do not call CelesTrak or Launch Library directly.
4. Admin can force a feed refresh (server-side only).

## Team docs

- `docs/HANDOVER.md` — onboarding
- `docs/ARCHITECTURE.md` — system shape
- `docs/FEEDS.md` — feed inventory
- `docs/ENV.md` — environment variables
- `docs/AUTH.md` — public vs gated routes
- `docs/PATH_MAP.md` — restructure path map
- `CONTRIBUTING.md` — how to ship changes

## Team documentation

Start with `docs/team/README.md`. It contains the project overview, repository map, frontend/backend handovers, routing, data, database, build, testing, and change guides.

## Deploy

Connect this repo to the existing Cloudflare project so env vars and the domain stay. Re-add GitHub Actions secrets on this repo after the cutover.
