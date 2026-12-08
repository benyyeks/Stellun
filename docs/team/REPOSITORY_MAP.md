# Repository map

## Top-level folders

| Path | Responsibility |
|---|---|
| `src/routes/` | TanStack file routes, loaders, API handlers, page composition |
| `src/components/` | Reusable UI organized by product area |
| `src/lib/` | Domain logic, browser helpers, RPC bridges, server helpers |
| `src/integrations/supabase/` | Supabase browser/server clients and auth middleware |
| `src/styles/` | Active global and area stylesheets |
| `src/hooks/` | React hooks |
| `src/assets/` | Imported/static source assets |
| `public/` | Public files served as-is |
| `supabase/migrations/` | Applied/live database migrations |
| `supabase/academy/` | Academy seed and schema support |
| `drizzle/` | Legacy/optional ORM schema; not the primary live SQL story unless intentionally adopted |
| `.github/workflows/` | Scheduled refresh jobs |
| `docs/` | Technical and team documentation |
| `tests/` | Test files |

## Route area map

| Route group | Files |
|---|---|
| Public root/about/legal | `src/routes/index.tsx`, `about.tsx`, `privacy.tsx`, `terms.tsx`, `auth.tsx` |
| Weather and sky | `conditions.tsx`, `sky.tsx`, `weather.tsx`, `neo.tsx`, `apod.tsx` |
| Mission explorers | `mars.tsx`, `roman.tsx`, `launches.tsx`, `intelligence.tsx`, `deepspace*.tsx` |
| Tracker | `tracker.tsx`, `tracker.index.tsx`, `tracker.$noradId.tsx` |
| Flow | `flow.tsx` |
| Authenticated shell | `_authenticated/route.tsx` |
| Academy | `_authenticated/academy*.tsx`, `academy/` routes |
| Ask/Admin/Settings | `_authenticated/ask.tsx`, `admin.tsx`, `settings.tsx`, `study-desk.tsx` |
| API routes | `api/*.tsx`, `api/public/*.tsx` |

## Component map

| Folder | Purpose |
|---|---|
| `components/site/` | Header, footer, shell, feedback, errors, Ask widget |
| `components/home/` | Home page feature blocks |
| `components/academy/` | Academy dashboards, learning resources, desk, reader, plans |
| `components/tracker/` | Globe, passes, comparison, favorites, catalog UI |
| `components/launches/` | Upcoming/past launches |
| `components/mars/` | Mars gallery and surface map |
| `components/deepspace/` | Deep-space/solar-system UI |
| `components/roman/` | Roman mission timeline and simulator |
| `components/flow/` | Flow lab canvas and controls |
| `components/ui/` | Reusable low-level UI primitives |

## Library map

| Folder/module | Purpose |
|---|---|
| `lib/rpc/` | TanStack `createServerFn` functions called by UI/routes |
| `lib/client/` | Browser state, storage, formatting, location, auth/profile helpers |
| `lib/domain/` | Astronomy, orbital and mission calculations |
| `lib/academy/` | Study workspaces, plans, flashcards, quiz, homework, reader |
| `lib/data/` | Static and derived glossary/research/object data |
| `lib/flow/` | Flow geometry, solver, particles, plots, profiles |
| `lib/pdf/` | PDF polyfills and text extraction |
| `*.server.ts` | Server-only cache, upstream fetch, feed, catalog, mail helpers |

## Entry points

- `src/routes/__root.tsx` — document shell, header, footer, theme script, global providers
- `src/router.tsx` — React Query/TanStack router construction
- `src/start.ts` — middleware, auth attachment, CSRF protection
- `src/server.ts` — Cloudflare Worker entry and SSR error normalization
- `src/routeTree.gen.ts` — generated TanStack route graph; never edit manually
- `src/styles/index.css` — active global stylesheet entry
