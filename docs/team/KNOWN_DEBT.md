# Known debt and migration cautions

## Current cautions

- CSS is preserved in `src/styles/layout.css` for visual safety rather than fully split yet.
- TanStack `inputValidator` usages may still need migration to `validator` in server functions.
- Drizzle is optional/legacy; Supabase migrations are the live database story until intentionally standardized.
- Legacy route names and redirect compatibility routes should be preserved where bookmarks or external links may exist.
- The route tree is generated and must not be edited manually.
- Dependency versions in TanStack and Vite may require coordinated upgrades.

## Build-risk areas

- Fixed headers and Academy shells
- Mars map frame and zoom transforms
- Fullscreen Chrome and pseudo-fullscreen behavior
- 3D canvases and mobile touch gestures
- PDF and office-document readers
- Academy state synchronization
- Ask streaming state and history
- CSS selector precedence accumulated across repeated patches

## Change policy

Before touching one of these areas:

1. Record the existing behavior.
2. Reuse shared helpers instead of creating a duplicate.
3. Test light/dark and mobile/desktop behavior.
4. Build and smoke-test before merging.
5. Document any intentional URL or data migration.

## Historical names

Orbitex/Lovable-era names or comments may still appear in migrations or old source. They are historical unless they affect deployed behavior or environment configuration.

## Lovable and git history

Do not rewrite or force-push history already pushed to the Lovable-connected branch. Lovable sync is based on the branch history and can lose project history if commits are rewritten.
