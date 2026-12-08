# Architecture

```text
[Browser]
    -> Cloudflare Worker (TanStack Start SSR + API)
         |-- Supabase (Postgres, Auth, Storage)
         |-- server functions -> upstream APIs (server only)

[GitHub Actions]
    --POST /api/public/refresh?slot=...--> Worker (secret header)
```

## Entry points

- Routes: `src/routes/` (file-based; includes `routes/__root.tsx`)
- Server wrapper: `src/server.ts`
- Start middleware: `src/start.ts`
- Styles: `src/styles.css` (single file; academy CSS merged in)

## Boundaries

- `src/lib/server/` and `*.server.ts` must not be imported from pure client components without a server-fn boundary.
- Feed upstream calls stay on the server. UI uses Supabase / server functions.

## Caching

Feed payloads live in Supabase cache tables / dedicated tables. Prefer stored data over live upstream calls in the UI.
