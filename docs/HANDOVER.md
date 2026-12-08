# STELLUN — Team handover

For frontend and backend engineers joining the project.

## 1. What you are inheriting

A working production app on **stellun.space** (Cloudflare Workers + Supabase). This repository is a **structural cleanup** of the previous `Stellun-explorer` tree: same behavior, clearer folders, dead files removed. Prefer **moving code** over rewrites unless a bug requires a change.

## 2. Environment variables

See `docs/ENV.md`. Summary:

- **Cloudflare project:** server secrets and `VITE_*` build-time public vars.
- **GitHub Actions:** `STELLUN_CRON_SECRET`, `STELLUN_SITE_URL` (and any job-specific secrets).
- Never put third-party API keys in client bundles. Supabase anon/publishable key is RLS-protected and is the main browser exception.

## 3. Feed ownership

See `docs/FEEDS.md`. Rules of thumb:

- **Writers:** GitHub cron and admin refresh (server only).
- **Readers:** UI via Supabase / server functions.
- **ISS** has its own high-frequency job; heavy catalogs are slower slots.
- Green in admin means the job finished; still verify `finished_at` / payload freshness.

## 4. Auth and routes

- Public: home, launches, tracker (browse), sky, weather, flow, about, privacy, terms, auth.
- Authenticated (`src/routes/_authenticated/`): academy, ask, settings, admin, research.
- Admin requires the admin role in Supabase (`user_roles` / equivalent). Do not weaken RLS to “make it work.”

## 5. RLS

Before changing tables, read policies in Supabase. Typical pattern:

- `anon` / `authenticated`: limited SELECT or INSERT (e.g. feedback).
- `service_role`: server-side writes for feeds and catalogs.

Document policy changes in the PR.

## 6. Known debt

- Some TanStack `inputValidator` usages may need `validator` renames.
- `src/styles.css` is large; section comments mark domains (`flow-`, `academy-`). Prefer prefixes over new global selectors.
- Large static modules live under `src/lib/data/` (glossary, essays). Prefer data edits there, not in route files.
- Dual history: `drizzle/` and `supabase/migrations` — treat **Supabase migrations** as the live DB story unless the team standardizes otherwise.
- Legacy names (Orbitex, Lovable, Netlify) may appear in old comments; ignore or delete when touched.

## 7. Tests and CI

- `bun run build` must pass before merge.
- `bun run lint` when available.
- Automated feed tests are thin; smoke-test critical paths after deploy (home, login, tracker, launches, admin refresh, flow plot).

## 8. Security baseline

- No upstream space API keys in client code.
- Cron endpoints require the shared secret header.
- Admin routes check role server-side.
- Do not log secrets or full auth tokens.

## 9. Public vs gated (product)

| Public | Behind sign-in |
|--------|----------------|
| Live explorers (tracker, launches, sky, flow) | Academy progress, workspaces |
| Marketing / about / legal | Ask STELLUN history |
| | Settings, admin |

## 10. Assets

- Logos / wordmarks under `src/assets/` and `public/` as used by the header.
- OG image for link previews must stay valid for `stellun.space`.

## 11. Decision log (do not relitigate without data)

- **LL2 / Launch Library:** refresh from GitHub Actions into Supabase; avoid Worker IP bans from browser-like traffic patterns.
- **ISS:** separate frequent refresh; display from stored telemetry + propagation where applicable.
- **Flow lab:** educational vortex-panel + integral boundary layer; not full CFD. Stall is a soft model.
- **Restructure (2026-12):** folders under `src/lib/{server,client,domain,academy,data,flow,pdf}`; see `docs/PATH_MAP.md`.

## 12. How to ship a feature

1. Put UI in `src/components/<area>/` and a thin route in `src/routes/`.
2. Server-only code in `src/lib/server/` (or `academy/plan/*.server.ts`).
3. Match existing glass / accent tokens in `styles.css`.
4. If you touch feeds, update `docs/FEEDS.md` and admin diagnostics labels.
5. Preview deploy, then production.
