# Authentication and authorization

## Authentication

Supabase Auth is the identity provider.

Browser state is created in `src/integrations/supabase/client.ts`. Session storage and preview behavior are handled by the same integration, including proxy-based lazy initialization.

## Server auth middleware

Protected server functions use `requireSupabaseAuth` from `src/integrations/supabase/auth-middleware.ts`.

The middleware:

1. Reads the authorization bearer token.
2. Creates a request-scoped Supabase client.
3. Verifies claims.
4. Supplies `userId` and claims in the server-function context.

Do not trust a browser-provided user ID without a server-verified context or RLS policy.

## Route gating

The pathless `_authenticated` layout gates:

- `/academy`
- `/settings`
- `/ask`
- `/admin`

Public routes do not require login, even if they live in the authenticated route directory for layout purposes.

## Supabase RLS

Database access must be protected in Supabase row-level-security policies. Browser keys are publishable keys and must not be treated as secret authorization.

Admin-only operations require both:

- verified identity/email allowlisting where implemented
- protected role checks

Do not weaken RLS to resolve a development error.

## Admin operations

Admin server functions should:

- validate authentication
- verify the admin role server-side
- avoid exposing privileged keys to browser bundles
- return only the minimum diagnostics needed by the UI

## Ask STELLUN

Ask requests use authenticated server/API boundaries. Personal study references and history must remain isolated per user.

## Security-sensitive files

- `src/start.ts`
- `src/server.ts`
- `src/integrations/supabase/auth-middleware.ts`
- `src/lib/rpc/admin.functions.ts`
- `src/routes/_authenticated/route.tsx`
- `src/routes/api/ask.tsx`
- `src/routes/api/public/*.tsx`
- Supabase migrations and RLS policies

## Change checklist

- Re-run anonymous and signed-in smoke tests.
- Verify direct API access is denied without auth where required.
- Verify a regular user cannot call admin functions.
- Verify RLS policies cover inserted/updated/deleted rows.
- Never return service-role credentials to browser code.
