# Path map (restructure)

Mechanical moves from the previous flat `src/lib/`. Behavior unchanged.

## lib/server/

admin.functions, api-cache.server, feed-registry.server, feedback-mail.server,
news-refresh.server, news.functions, satellite-catalog.server, shared-list.functions,
stellun-data.functions, stellun-fetch.server, supabase-write

## lib/client/

ask-history, error-*, export-data, favorites, format, location, preset-avatars,
profile, profiles, share-settings, sim-clock, storage-migrate, tap-gesture, utils

## lib/domain/

astronomy, geometry, horizons-queries, launch-live, mars-*, missions, orbit-class,
passes, roman, sat-queries, satellite, stellun-knowledge

## lib/academy/

academy-*, book-*, books, daily*, homework, quiz-client, reader-*, study-*,
workspace-*, wishlist, office-text, plan/* (was lib/plan)

## lib/data/

glossary, glossary-extra, object-essays, research-library

## lib/flow/

Unchanged folder (panel solver, smoke, plot-system, …)

## lib/pdf/

pdf-polyfills, pdf-text, pdf-worker-shim

## Removed (unused / duplicate)

- src/terms.tsx, src/privacy.tsx, src/__root.tsx, src/index.tsx (routes/ copies are canonical)
- src/styles/academy.css (merged into styles.css)
- github/workflows/ (duplicate of .github/workflows)
- orphan *.test.js, flow/cp-chart.tsx if unused

## Import pattern

```ts
// before
import { useProfile } from "@/lib/profile";
// after
import { useProfile } from "@/lib/client/profile";
```

## lib/rpc/ (createServerFn modules)

TanStack Start blocks client imports of anything under `**/server/**`.
Modules that export `createServerFn` and are called from routes/components live in `lib/rpc/`:

- admin.functions.ts
- news.functions.ts
- shared-list.functions.ts
- stellun-data.functions.ts

True server-only modules (only used from API routes / other server code) stay in `lib/server/` with `.server.ts` names.

`supabase-write.ts` is a browser helper → `lib/client/supabase-write.ts`.

## Server modules and TanStack import protection

TanStack Start **denies client imports of any path matching `**/server/**`**.

That is why server helpers live at `src/lib/*.server.ts` (suffix), not under a folder named `server/`.

- `src/lib/*.server.ts` — true server-only (cache, fetch, feed registry, catalog, mail)
- `src/lib/rpc/*.functions.ts` — `createServerFn` modules; safe for routes/components to import (RPC bridge)
- `src/lib/client/supabase-write.ts` — browser write helper

Do not reintroduce a `src/lib/server/` directory.
