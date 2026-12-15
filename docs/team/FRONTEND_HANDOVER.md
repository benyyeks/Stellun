# Frontend Developer Handover

## Recommended First-Day Reading

1. [Project Overview](PROJECT_OVERVIEW.md)
2. [Source Map](SOURCE_MAP.md)
3. [Routing and Pages](ROUTING.md)
4. [Development Workflow](DEVELOPMENT_WORKFLOW.md)
5. [Testing and Release](TESTING_AND_RELEASE.md)

## What Frontend Owns

Frontend work covers:

- TanStack file routes
- React components
- Responsive layouts
- Theme and display settings
- Loading and error states
- Browser storage
- Supabase browser auth/session access
- Accessibility
- 3D, SVG, Canvas, PDF, and chart UI
- RPC calls through `useServerFn` or server function imports

## Start a Change

For a route change:

1. Locate the route in `src/routes/`.
2. Keep loader and metadata concise.
3. Move reusable UI into `src/components/<area>/`.
4. Move calculations or reusable browser logic into `src/lib/`.
5. If the route is generated, run the router build or dev server instead of editing `src/routeTree.gen.ts`.

For a component change:

1. Find the matching component folder under `src/components/`.
2. Use existing `.glass`, `.btn`, `.chip`, and Academy tokens before inventing new global classes.
3. Preserve light/dark behavior.
4. Verify phone and desktop breakpoints.
5. Avoid adding global selectors unless they are intentionally shared.

For a data-driven page:

1. Prefer an existing RPC function in `src/lib/rpc/`.
2. Use TanStack Query for loading/caching where the page uses React Query.
3. Add skeleton, empty, and error states.
4. Do not call upstream APIs directly from the browser.

## Root Shell

`src/routes/__root.tsx` owns:

- HTML and head metadata
- Theme bootstrap script
- Query provider
- Header
- Footer
- Root error reporting
- Floating Ask widget
- 404/error surfaces
- Space-field background

Changes affecting every page usually belong in or around this file.

## Authentication UX

Public page behavior is defined by `src/routes/_authenticated/route.tsx`. It redirects only protected prefixes:

- `/academy`
- `/settings`
- `/ask`
- `/admin`

Frontend auth checks are user experience only. Authorization must remain enforced by Supabase RLS and server middleware.

## Styling

The active stylesheet entry is:

- `src/styles/index.css` (loaded from `__root.tsx`)
- `src/styles/layout.css` (original monolithic cascade)
- `src/styles/flow-run-and-compare-plot.css` (first area patch, imported after layout)

The layout file is the exact original cascade kept to prevent regressions. Area patches are imported after it so they can override specific rules (e.g. light-mode Run simulation button). Future CSS split work must stay incremental and tested after each section.

When changing styles:

- Use existing design variables.
- Keep component styles scoped or section-prefixed when practical.
- Verify light mode and dark/system mode.
- Verify 320–390px phones, tablet widths, and desktop.
- Check fixed headers, drawers, fullscreen states, and page overflow.

## Key Frontend Areas

### Homepage

Primary file: `src/routes/index.tsx`
UI components: `src/components/home/` and `src/components/site/`

### Tracker

Routes: `src/routes/tracker.tsx`, `tracker.index.tsx`, `tracker.$noradId.tsx`
Components: `src/components/tracker/`
Domain: `src/lib/domain/satellite.ts`, `sat-queries.ts`, `passes.ts`

### Academy

Routes: `src/routes/_authenticated/academy*.tsx`
Components: `src/components/academy/`
Libraries: `src/lib/academy/`

### Ask

Route: `src/routes/_authenticated/ask.tsx`
Widget: `src/components/site/ask-widget.tsx`
History: `src/lib/client/ask-history.ts`

### Flow

Route: `src/routes/flow.tsx`
Components: `src/components/flow/`
Solver: `src/lib/flow/`

## Browser State

Common browser state areas:

- Favorites: `src/lib/client/favorites.ts`
- Observer location: `src/lib/client/location.ts`
- Simulation clock: `src/lib/client/sim-clock.ts`
- Academy preferences: `src/lib/academy/academy-prefs.ts`
- Study workspaces: `src/lib/academy/study-workspace.ts`
- Ask history: `src/lib/client/ask-history.ts`
- Migration from legacy storage: `src/lib/client/storage-migrate.ts`

Do not duplicate browser persistence logic across components.

## Frontend Smoke Checklist

- Home loads and news/APOD states recover correctly.
- Header, mobile menu, and 404/error pages work.
- Auth redirect returns to the intended protected route.
- Tracker search, groups, compare, and detail routes work.
- Launches and launch countdown watch links remain correct.
- Academy dashboard, one workspace, one reader, and one quiz load.
- Flow solver, controls, and plot exports work.
- Light/dark/system display choices remain consistent.
- No horizontal overflow appears on phone widths.
