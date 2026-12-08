# Backend Developer Handover

## Recommended First-Day Reading

1. [Project Overview](PROJECT_OVERVIEW.md)
2. [Source Map](SOURCE_MAP.md)
3. [Data and State Flow](DATA_FLOWS.md)
4. [Authentication](../AUTH.md)
5. [Environment Variables](../ENV.md)
6. [Feed Refreshes](../FEEDS.md)

## What Backend Owns

Backend work covers:

- Cloudflare Worker entry and middleware
- TanStack server functions
- Supabase authentication verification
- Supabase database reads and writes
- Row-level security
- Feed registry and cache refreshes
- Scheduled GitHub Actions
- Protected cron and admin endpoints
- Error reporting
- Feedback mail and AI provider calls
- External API credentials and rate limits

## Runtime Entry Points

- `src/server.ts` — Worker request entry
- `src/start.ts` — TanStack middleware and CSRF setup
- `src/integrations/supabase/auth-middleware.ts` — bearer JWT verification
- `src/lib/rpc/` — UI-callable server functions
- `src/lib/*.server.ts` — server-only implementation modules
- `src/routes/api/` — direct HTTP API route handlers

## Critical TanStack Boundary

TanStack Start denies client imports from paths matching `**/server/**`.

Use:

| Purpose | Location |
|---|---|
| RPC callable from UI | `src/lib/rpc/*.functions.ts` |
| Server-only cache/fetch/feed helpers | `src/lib/*.server.ts` |
| Academy server plan implementation | `src/lib/academy/plan/*.server.ts` |
| Browser-only state and writes | `src/lib/client/` |

Never recreate `src/lib/server/`.

## RPC Pattern

A route or component should call a module in `src/lib/rpc/` through a TanStack server function boundary.

Keep these concerns separate:

- RPC: authentication context and public export shape
- Server helpers: external requests and database operations
- Domain: calculation or transformation logic
- Route: request transport and response validation

## Authentication

Two authentication layers exist:

1. Browser layout checks with Supabase Auth for UX and route redirects.
2. Server middleware verification of bearer JWT claims.

Backend authorization must never rely only on redirect behavior.

Supabase RLS is the final database policy boundary. Admin operations also require server-side role/allowlist verification.

## Feed Refresh Architecture

Normal browser traffic should not hammer upstream providers.

GitHub Actions or admin operations call refresh routes, which update Supabase cache/catalog tables. UI reads the stored or cached result.

Primary refresh routes:

- `/api/public/refresh`
- `/api/public/refresh-news`
- `/api/public/ingest`

Refresh credentials:

- Shared cron secret
- NASA API key
- Provider-specific credentials
- Launch Library credentials if enabled

Never expose these values to `VITE_*` variables or client code.

## Supabase Areas

- Browser client: `src/integrations/supabase/client.ts`
- Server auth middleware: `src/integrations/supabase/auth-middleware.ts`
- Generated database types: `src/integrations/supabase/types.ts`
- Migrations: `supabase/migrations/`
- Supabase config: `supabase/config.toml`
- Optional legacy ORM: `drizzle/`

For schema changes:

1. Add a Supabase migration.
2. Update generated or source database types if required.
3. Update RLS policies and server operations together.
4. Document environment or migration prerequisites.

## GitHub Workflows

- `stellun-feed-cron.yml` — general feed refresh schedule
- `stellun-iss-refresh.yml` — high-frequency ISS refresh
- `stellun-catalog-ingest.yml` — satellite catalog ingestion
- `stellun-ll2-seed.yml` — Launch Library seed workflow

Before changing a workflow:

- Confirm endpoint path and cron secret names.
- Preserve staggered refresh slots.
- Avoid increasing provider request volume.
- Update diagnostics labels and documentation.

## Error Handling

The Worker normalizes catastrophic SSR responses and adds security headers. Root-level client error reporting sends client failures to an RPC-backed event table.

Backend errors should:

- Avoid leaking secrets or upstream response bodies.
- Preserve a useful diagnostic code or category.
- Not claim success if no stored payload was updated.
- Be visible in admin diagnostics when operationally relevant.

## Backend Change Recipes

### Add a Stored Feed

1. Register feed metadata in `src/lib/feed-registry.server.ts`.
2. Implement or reuse refresh logic in `src/lib/*-refresh.server.ts` or catalog modules.
3. Add the feed to an appropriate refresh slot.
4. Add cache-table migration or existing table support.
5. Add UI reading logic with empty/error/freshness states.
6. Update admin labels and `docs/FEEDS.md`.

### Add an RPC

1. Define it in `src/lib/rpc/`.
2. Attach authentication middleware only when required.
3. Validate inputs.
4. Call server-only modules or Supabase from the handler.
5. Return a narrow serializable payload.
6. Add UI loading/error handling.

### Change Authorization

1. Update the route or server middleware if the UX boundary changes.
2. Update Supabase RLS and role checks.
3. Test signed-out, signed-in, and wrong-role cases.
4. Never rely only on hiding a button or route.

## Backend Smoke Checklist

- Signed-out RPC calls fail or return public results appropriately.
- Signed-in RPC calls resolve the correct user ID.
- Wrong-role admin calls are rejected.
- Refresh endpoints reject missing or invalid cron secrets.
- Cache timestamps advance only after real successful writes.
- Upstream failures are contained and reported.
- Supabase migrations apply cleanly.
- Security headers remain present on Worker responses.

## Environment Variables

- `SERPAPI_API_KEY` enables server-only trusted-domain web research for Stellun AI. It must remain out of browser bundles and `VITE_*` variables.
