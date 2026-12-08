# Development workflow

## Before starting

1. Read `PROJECT_OVERVIEW.md` and `REPOSITORY_MAP.md`.
2. Identify the route/component/library area affected.
3. Search for existing implementations before duplicating logic.
4. Confirm whether the change is public, authenticated, or server-only.
5. Confirm whether Supabase migrations or environment variables are needed.

## Working in small sections

For structure-heavy changes:

1. Make one category of change at a time.
2. Preserve route names and public URLs.
3. Move or extend existing code rather than rewriting behavior.
4. Run static/build checks before moving to the next section.
5. Verify the pages touched before splitting CSS or moving more files.

## Frontend workflow

- Route files compose pages and loaders.
- Components own UI.
- Browser helpers own local state and storage.
- Domain helpers own calculations.
- RPC modules own server-function boundaries.

See `FRONTEND_HANDOVER.md`.

## Backend workflow

- RPC modules live in `src/lib/rpc/`.
- Server-only helpers use `src/lib/*.server.ts`.
- No module may live under `src/lib/server/`.
- Direct API handlers live in `src/routes/api/`.

See `BACKEND_HANDOVER.md`.

## Database workflow

- Add Supabase migrations under `supabase/migrations/`.
- Update RLS and generated types as required.
- Test owner, anonymous, and cross-user access.

## Verification before commit

- Run `bun run build` or `npm run build`.
- Run `bun run lint` or `npm run lint`.
- Smoke-test home, auth, tracker, launches, Academy, and Flow when shared behavior is touched.
- Check light/dark/mobile layouts for UI changes.
- Review `git diff --check`.
