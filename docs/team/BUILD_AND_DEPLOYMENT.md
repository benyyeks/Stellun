# Build and deployment

## Build stack

STELLUN uses:

- Vite 8
- TanStack Start/Router
- Nitro
- Cloudflare Worker target
- Supabase
- GitHub Actions

## Production build

```bash
bun run build
```

or:

```bash
npm run build
```

The build verifies route generation and application bundling, but it does not replace manual smoke tests.

## Worker entry

`src/server.ts` wraps the TanStack server entry and applies:

- SSR error normalization
- security headers
- catastrophic SSR fallback
- server entry lazy loading

`src/start.ts` configures:

- request middleware
- CSRF middleware
- Supabase auth attachment
- error middleware

## Cloudflare configuration

The Lovable/TanStack configuration injects most Vite, Nitro, and Cloudflare defaults. Avoid manually duplicating included plugins.

Before deploying:

- confirm environment variables exist in Cloudflare
- confirm Supabase URL/key values match the target environment
- confirm cron secret matches GitHub Actions
- confirm public domain URLs and redirects
- confirm the Worker entry remains connected to `src/server.ts`

## Supabase configuration

Supabase migrations must be applied to the target project separately. A build does not guarantee database migrations or RLS policies are deployed.

## GitHub Actions configuration

Required repository secrets commonly include:

- `STELLUN_CRON_SECRET`
- `STELLUN_SITE_URL`
- provider-specific secrets required by workflow scripts

After repository cutover or transfer, GitHub secrets must be re-added.

## Deployment smoke tests

Test at least:

- home
- auth sign-in and sign-out
- tracker index and detail
- launches
- one Academy route
- Ask page
- one refresh/admin status page if credentials exist
- Flow if touched

Also test:

- 404 and error fallback
- mobile navigation
- dark/light/system display
- security headers
- public API endpoints require/accept the correct auth method

## Rollback safety

- Preserve public route names.
- Do not rewrite Lovable-pushed git history.
- Prefer additive database migrations.
- Avoid destructive feed/cache schema changes.
- If changing an upstream feed contract, keep old read fallbacks until the new payload is verified.
