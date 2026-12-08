# STELLUN

Independent space intelligence platform for students and curious minds. Live orbital data, launches, sky conditions, academy tools, and a 2D flow lab.

**Site:** https://stellun.space  
**Tagline:** See beyond the sky

STELLUN is not affiliated with NASA, NOAA, ESA, or any agency. Numbers come from named public sources or documented calculations. When a feed is down, the UI says so.

## Stack

| Layer | Technology |
|-------|------------|
| App | TanStack Start (Vite) + React + TypeScript |
| Deploy | Cloudflare Workers |
| Data / Auth | Supabase (Postgres, Auth, Storage, RLS) |
| Jobs | GitHub Actions (feed refresh, ISS, catalog, LL2 seed) |
| Styles | Single design system in `src/styles.css` (glass, accent panel) |

## Quick start

```bash
bun install
bun run dev
```

Copy env vars from the Cloudflare project / team vault (see `docs/ENV.md`). Never commit secrets.

```bash
bun run build    # production build
bun run lint
```

## Repository map

```text
src/
  routes/           # Pages and API routes (TanStack file router)
  components/       # UI by product area (academy, flow, tracker, site, …)
  lib/
    server/         # Server functions, feeds, cache, mail
    client/         # Browser hooks and helpers
    domain/         # Satellites, missions, astronomy, mars, …
    academy/        # Study desk, plans, books, quiz
    data/           # Large static datasets (glossary, essays)
    flow/           # Virtual 2D wind tunnel
    pdf/            # PDF helpers for the reader
  integrations/     # Supabase client
  styles.css        # Global design system
  assets/
docs/               # Architecture, feeds, env, handover
.github/workflows/  # Scheduled feed and catalog jobs
supabase/           # SQL migrations
public/             # Static assets
```

## Product areas

| Area | Route examples | Notes |
|------|----------------|-------|
| Home | `/` | APOD, news, competitions, entry points |
| Launches | `/launches` | Upcoming / past; data via Supabase + cron |
| Orbital tracker | `/tracker` | Stations, catalogs, detail pages |
| Sky / weather | `/sky`, `/weather` | Observing conditions |
| Space weather | (site section) | NOAA-linked feeds |
| Mission intelligence | `/intelligence` | Mission previews |
| Deep space / Mars | `/deepspace`, `/mars` | Explorers and essays |
| Academy | `/academy/*` | Auth; workspaces, study desk, practice |
| Ask STELLUN | `/ask` | Auth; grounded assistant |
| Flow tunnel | `/flow` | Client-side 2D aerodynamics lab |
| Admin | `/admin` | Auth + admin role; feed diagnostics |

## Data flow (short)

1. **GitHub Actions** call protected refresh endpoints on a schedule (and optional manual runs).
2. Workers write **Supabase** (cache tables / catalog / launches).
3. The **site reads Supabase** for display. Users do not call upstream APIs like CelesTrak or LL2 from the browser.
4. **Admin** can force a feed refresh; still server-side only.

Details: `docs/FEEDS.md`, `docs/ARCHITECTURE.md`.

## Team docs

- `docs/HANDOVER.md` — onboarding for frontend and backend
- `docs/ARCHITECTURE.md` — system shape
- `docs/FEEDS.md` — feed inventory and refresh model
- `docs/ENV.md` — environment variables
- `docs/PATH_MAP.md` — old path → new path (restructure reference)

## Deploy

Production is the exising Cloudflare project pointed at this repo. Env vars stay on the Cloudflare project when you reconnect Git. GitHub Actions secrets must be set on **this** repo if jobs run here.

## License / affiliation

Independent educational project. Cite upstream data sources in UI where required. Not an official agency product.
