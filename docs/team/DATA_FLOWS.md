# Data and state flow

## Data principles

STELLUN separates browser state, stored feed data, server RPC operations, upstream API calls, and domain calculations.

The default rule is:

- Browser calls RPC functions or reads Supabase with RLS.
- Scheduled/admin server operations refresh upstream feeds.
- UI reads stored/cached payloads rather than calling upstream providers directly.
- Pure calculations live in `src/lib/domain/` or feature libraries.

## Browser state

The client uses a mix of React Query, Supabase, and localStorage/sessionStorage.

Examples:

| State | Location | Persistence |
|---|---|---|
| React Query API data | TanStack Query | Memory/cache |
| Supabase auth | Supabase integration | Supabase/auth storage |
| Favorites | `src/lib/client/favorites.ts` | Browser/local database helpers |
| Observer location | `src/lib/client/location.ts` | Browser storage |
| Simulation clock | `src/lib/client/sim-clock.ts` | Browser state |
| Academy preferences | `src/lib/academy/academy-prefs.ts` | localStorage |
| Study workspaces | `src/lib/academy/study-workspace.ts` | Browser/Supabase sync |
| Ask history | `src/lib/client/ask-history.ts` | localStorage/session handoffs |

Do not put server-only secrets or privileged credentials in browser state.

## TanStack RPC flow

```text
React route/component
  -> src/lib/rpc/*.functions.ts
  -> TanStack createServerFn
  -> src/lib/*.server.ts or Supabase
  -> serializable result
  -> React Query/component state
```

RPC modules should validate input and return only data intended for the caller.

## Feed refresh flow

```text
GitHub Action or admin action
  -> protected /api/public/refresh route
  -> feed registry / refresh server modules
  -> upstream public APIs
  -> Supabase cache/catalog tables
  -> normal page RPC/Supabase read
```

Refresh credentials and upstream API keys stay server-side.

Primary refresh modules:

- `src/lib/feed-registry.server.ts`
- `src/lib/news-refresh.server.ts`
- `src/lib/satellite-catalog.server.ts`
- `src/lib/stellun-fetch.server.ts`
- `src/lib/api-cache.server.ts`

## Supabase flow

Browser reads and writes use the publishable Supabase client plus RLS. Privileged server operations use server-side environment credentials only where explicitly required and implemented.

Supabase responsibilities include:

- auth
- profiles
- Academy state
- workspaces and books
- saved lists
- feed cache tables
- catalog and feed diagnostic data
- feedback and error events

A browser success state must not imply that server-side privileges or unapproved data access exist.

## Academy flow

The Academy combines local-first persistence, Supabase synchronization, and server plan generation.

Important modules:

- `src/lib/academy/study-workspace.ts`
- `src/lib/academy/academy-sync.ts`
- `src/lib/academy/daily-plan-client.ts`
- `src/lib/academy/plan/`
- `src/lib/academy/reader-highlights.ts`
- `src/lib/academy/workspace-cards.ts`

Study uploads and metadata remain local according to the project policy. Blob/session links must be revoked when removed or unmounted.

## Ask STELLUN flow

Ask STELLUN uses the existing authenticated streaming/API endpoint. It should send only available references and notes. It must not claim access to unread files or unavailable workspace content.

## Stellun AI web research

When a question needs facts beyond live STELLUN feeds, `/api/ask` may call SerpAPI from the server using `SERPAPI_API_KEY`.

The SerpAPI helper:

- restricts results to trusted aerospace, aviation, astronomy, weather, standards, and STEM domains
- filters malformed and untrusted URLs
- caches short-lived results in server memory
- provides numbered titles, URLs, dates, and snippets to the model
- requires external claims to include source markers and a linked Sources section

No SerpAPI key or raw secret may be sent to browser code. If the key is absent or research fails, Stellun AI continues from live STELLUN context and mission knowledge without claiming that it searched the web.

## Error and freshness flow

Data UI should support:

- loading/skeleton state
- successful stored data
- stale/freshness indicator when applicable
- feed unavailable state
- empty state
- retry or manual refresh where authorized

Do not display a feed as live if the UI only has cached data.
