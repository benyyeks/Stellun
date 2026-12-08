# Contributing

## Rules

1. Prefer **moving or extending** existing code over rewrites.
2. Do not put upstream API keys in client bundles.
3. Server-only logic belongs in `src/lib/*.server.ts`; RPC modules belong in `src/lib/rpc/`. Do not create `src/lib/server/`.
4. Match existing glass / accent tokens in `src/styles/tokens.css` and edit the relevant top-level area file such as `academy.css`, `flow.css`, or `tracker.css`.
5. `bun run build` must pass before merge.

## Layout

- Pages: thin files under `src/routes/`
- UI: `src/components/<area>/`
- Domain logic: `src/lib/domain/` or `src/lib/academy/`
- Feeds / cache: `src/lib/*.server.ts`
- RPC boundaries: `src/lib/rpc/`

## Feeds

If you change a feed, update `docs/FEEDS.md` and admin diagnostics labels. Writers are cron and admin only; the UI reads stored data.

## PRs

- Describe behavior change (or “structure only”).
- Note any new env vars.
- Smoke-test: home, auth, tracker, launches, one academy path, flow if touched.
