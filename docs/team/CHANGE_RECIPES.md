# Common change recipes

## Change an existing public page

1. Open `src/routes/<page>.tsx`.
2. Keep route metadata and loader logic in the route.
3. Move UI and reusable state to `src/components/<area>/`.
4. Update RPC/domain/browser modules rather than embedding logic in JSX.
5. Run the page in light/dark and phone/desktop layouts.

## Add a public page

1. Create the route file under `src/routes/`.
2. Add a focused component in `src/components/<area>/`.
3. Add loader/query/error states.
4. Add head metadata and social metadata if relevant.
5. Regenerate the route tree by running the app/build.
6. Add navigation if intended.

## Add an authenticated page

1. Place the route under `src/routes/_authenticated/`.
2. Confirm the path is included in route auth gating.
3. Verify server RPC calls require authentication.
4. Verify RLS restricts user-owned records.
5. Add signed-out and wrong-user tests.

## Add an RPC server function

1. Add or extend a file in `src/lib/rpc/`.
2. Attach `requireSupabaseAuth` if personal/auth-only.
3. Validate input.
4. Call server-only modules or request-scoped Supabase client.
5. Return a serializable UI payload.
6. Update route/component loading and error states.

## Add a feed

1. Register feed metadata and category.
2. Implement refresh logic in a server-only module or feed registry.
3. Choose a cache table or storage contract.
4. Add refresh slot/workflow coverage.
5. Update admin diagnostics labels.
6. Update `docs/FEEDS.md` and `docs/team/DATA_FLOWS.md`.

## Add a database table

1. Create a Supabase migration.
2. Define RLS policies.
3. Update generated types if necessary.
4. Add browser/server access modules.
5. Test signed-out, owner, and cross-user behavior.

## Change CSS

For now:

1. Prefer a small area patch file under `src/styles/` (e.g. `flow-run-and-compare-plot.css`) imported **after** `layout.css` in `index.css`, instead of rewriting large blocks inside `layout.css`.
2. Edit `src/styles/layout.css` only when a shared/page change truly belongs in the base cascade.
3. Preserve existing selector order and section comments in `layout.css`.
4. Prefer existing variables and existing component classes.
5. Verify light/dark and responsive layouts.

Only expand the CSS split after the active cascade is verified and the change is page-tested.

## Change authentication

1. Review `src/routes/_authenticated/route.tsx`.
2. Review `src/integrations/supabase/auth-middleware.ts`.
3. Update route UX and server enforcement together.
4. Update RLS policies.
5. Test anonymous, signed-in, expired, and admin cases.

## Change the route tree

Do not edit `src/routeTree.gen.ts` manually.

1. Change/add route source files.
2. Run router generation/build.
3. Review generated route additions.
4. Verify public URLs and auth boundaries.

## Change a launch watch link

Launch-link eligibility must use the shared browser-safe timing helper.

Check cards and boundary tests against the shared launch window helper instead of duplicating timing logic.

## Change Tracker comparison behavior

Resolve out-of-group IDs through the shared satellite query cache.

Preserve saved comparisons when:

- a satellite group changes
- the user reopens the tracker
- out-of-group IDs remain valid

## Change Mars interaction behavior

Transform only the inner stage. Keep the outer frame fixed.

Preserve synchronized view state and non-passive cursor-anchored wheel/touch zoom behavior.
