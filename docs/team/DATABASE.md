# Database guide

## Database provider

Supabase PostgreSQL is the primary database. Supabase Auth and Storage are also used according to the feature.

The live migration source is:

- `supabase/migrations/`

Drizzle files exist under `drizzle/` for legacy or optional use. Do not assume they replace Supabase migrations.

## Schema areas

Supabase migrations cover projects including:

- profiles and avatars
- refresh cycle tracking
- API quota tracking
- Ask server replies
- admin inbox
- Academy content and user state
- quiz data
- daily plans

Check migration history before adding tables or policies.

## Browser access

The browser uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` with RLS.

Browser code may read/write only what RLS permits. Do not compensate for missing RLS with hidden UI controls.

## Server access

Server middleware verifies a bearer token and creates a request-scoped Supabase client.

Privileged credentials must stay server-only. If a privileged operation is required, document it and verify the RPC authorization boundary.

## Migration workflow

1. Read existing migrations and generated types.
2. Define the smallest table/policy change.
3. Add a timestamped SQL migration under `supabase/migrations/`.
4. Add or update RLS policies.
5. Update generated database types if the repository uses them.
6. Update server/browser modules.
7. Test anonymous, owner, and wrong-user access.

## RLS rules

- Every user-owned table should define explicit owner policies.
- Public read tables should have narrowly scoped public SELECT policies.
- Writes to public data should be limited to service/admin operations where appropriate.
- Admin tables should use server verification and protected role policies, not only frontend checks.

## Academy sync

Academy state may combine browser storage with server synchronization. Preserve the project rule that Academy workspaces persist locally and handoffs use session storage independent of streamed assistant conversations.

When changing synchronization:

- preserve local continuity
- prevent cross-user leakage
- handle signed-out and signed-in transitions
- avoid overwriting newer local state unexpectedly

## Safe verification

- Apply migrations to a test project or branch.
- Test direct Supabase reads/writes from a signed-out session.
- Test the same operations as another signed-in user.
- Verify cascade/constraint behavior.
- Confirm indexes for frequently queried columns.
