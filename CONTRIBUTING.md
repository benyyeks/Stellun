# Contributing

## Rules

1. Prefer **moving or extending** existing code over rewrites.
2. Do not put upstream API keys in client bundles.
3. Server-only logic belongs in `src/lib/server/` or `*.server.ts`.
4. Match existing glass / accent tokens in `src/styles.css`. Prefer section prefixes over new global selectors.
5. `bun run build` must pass before merge.

## Layout

- Pages: thin files under `src/routes/`
- UI: `src/components/<area>/`
- Domain logic: `src/lib/domain/` or `src/lib/academy/`
- Feeds / cache: `src/lib/server/`

## Feeds

If you change a feed, update `docs/FEEDS.md` and admin diagnostics labels. Writers are cron and admin only; the UI reads stored data.

## PRs

- Describe behavior change (or “structure only”).
- Note any new env vars.
- Smoke-test: home, auth, tracker, launches, one academy path, flow if touched.
