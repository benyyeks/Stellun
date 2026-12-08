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
- Stylesheets are split into top-level area CSS files under `src/styles/`; section comments remain inside each area file.

## Team documentation hub

Use `docs/team/README.md` as the primary onboarding index.

- Frontend: `docs/team/FRONTEND_HANDOVER.md`
- Backend: `docs/team/BACKEND_HANDOVER.md`
- Repository navigation: `docs/team/REPOSITORY_MAP.md`
- Routing: `docs/team/ROUTING.md`
- Data: `docs/team/DATA_FLOWS.md`
- Database: `docs/team/DATABASE.md`
- Local setup: `docs/team/LOCAL_DEVELOPMENT.md`
- Deployment: `docs/team/BUILD_AND_DEPLOYMENT.md`
- Testing: `docs/team/TESTING.md`
