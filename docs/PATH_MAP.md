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
