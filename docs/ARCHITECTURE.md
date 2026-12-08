# Architecture

```text
[Browser] -> Cloudflare Worker (TanStack Start SSR + API routes)
                |-- reads/writes --> Supabase (Postgres, Auth, Storage)
                |-- server functions --> upstream APIs only on server
[GitHub Actions] --POST /api/public/refresh?slot=...--> Worker (secret header)
```

## App entry

- Routes: `src/routes/` (file-based).
- Root layout: `src/routes/__root.tsx`.
- Server: `src/server.ts` / `src/start.ts` as configured in Vite.

## Server boundary

- Files under `src/lib/server/` and `*.server.ts` must not be imported from pure client components without a server-fn boundary.
- Use TanStack `createServerFn` patterns already present in admin and data modules.

## Caching

- Feed payloads: Supabase cache / dedicated tables (see feed registry).
- UI should prefer stored data over live upstream calls.

## Frontend

- React components by domain under `src/components/`.
- Global CSS: `src/styles.css` (design tokens, glass, page sections).
