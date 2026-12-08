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
- Styles: `src/styles/index.css` imports `src/styles/layout.css`, which currently preserves the complete original cascade

## Boundaries

- `*.server.ts` must not be imported from pure client components without a server-fn boundary.
- Do not use `src/lib/server/`; true server-only helpers use `src/lib/*.server.ts`, while RPC modules use `src/lib/rpc/`.
- Feed upstream calls stay on the server. UI uses Supabase / server functions.

## Caching

Feed payloads live in Supabase cache tables / dedicated tables. Prefer stored data over live upstream calls in the UI.

## Team navigation

Use `docs/team/README.md` for the role-specific and operational handover guides.
