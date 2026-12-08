# STELLUN — Team handover

## What you are inheriting

Production app on **stellun.space** (Cloudflare Workers + Supabase). This repo is a **structural cleanup** of Stellun-explorer: same behavior, clearer folders, dead duplicates removed.

## Environment

See `docs/ENV.md`. Secrets live on the Cloudflare project; GitHub Actions secrets must be set on **this** repo.

## Feeds

See `docs/FEEDS.md`. Writers: cron + admin. Readers: UI via Supabase / server functions.

## Auth

See `docs/AUTH.md`. Public explorers vs gated academy/ask/admin.

## Known debt

- Some TanStack `inputValidator` may need renaming to `validator`.
- `src/styles.css` is large; academy block is already merged at the bottom. Prefer prefixes.
- Dual history: prefer `supabase/migrations` as the live DB story unless the team standardizes otherwise.
- Legacy names (Orbitex, Lovable) may appear in old comments; ignore or delete when touched.

## Security baseline

- No upstream space API keys in client code.
- Cron endpoints require the shared secret.
- Admin routes check role server-side.

## How to ship

1. UI in `src/components/<area>/`, thin route in `src/routes/`.
2. Server-only in `src/lib/server/` or `academy/plan/*.server.ts`.
3. Match design tokens in `styles.css`.
4. Update docs if feeds or env change.
5. Preview deploy, then production.

## Path map

See `docs/PATH_MAP.md` for old flat `lib/` → new folders.
