# Path map (restructure)

Mechanical moves from the previous flat `src/lib/` layout. Behavior unchanged.

## lib/server/

- admin.functions.ts
- api-cache.server.ts
- feed-registry.server.ts
- feedback-mail.server.ts
- news-refresh.server.ts
- news.functions.ts
- satellite-catalog.server.ts
- shared-list.functions.ts
- stellun-data.functions.ts
- stellun-fetch.server.ts
- supabase-write.ts

## lib/client/

- ask-history.ts
- error-*.ts
- export-data.ts, favorites.ts, format.ts, location.ts
- preset-avatars.ts, profile.ts, profiles.ts
- share-settings.ts, sim-clock.ts, storage-migrate.ts
- tap-gesture.ts, utils.ts

## lib/domain/

- astronomy, geometry, horizons-queries, launch-live
- mars-*, missions, orbit-class, passes, roman
- sat-queries, satellite, stellun-knowledge

## lib/academy/

- academy-*, book-*, books, daily*, homework, quiz-client
- reader-*, study-*, workspace-*, wishlist, office-text
- plan/* (was lib/plan)

## lib/data/

- glossary.ts, glossary-extra.ts, object-essays.ts, research-library.ts

## lib/flow/ (unchanged folder)

- panel solver, smoke, plot-system, profiles, …

## lib/pdf/

- pdf-polyfills.ts, pdf-text.ts, pdf-worker-shim.ts

## Removed

- src/terms.tsx (duplicate of routes/terms.tsx)
- src/components/flow/cp-chart.tsx (unused)
- src/styles/academy.css (merged into styles.css)
- github/workflows/ (duplicate of .github/workflows)
- orphan *.test.js without modules
- .lovable/ plans (if present)

## Import pattern

```ts
// before
import { useProfile } from "@/lib/profile";
// after
import { useProfile } from "@/lib/client/profile";
```
