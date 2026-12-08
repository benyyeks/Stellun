# Routing guide

## Routing system

STELLUN uses TanStack Start file-based routing.

A route file in `src/routes/` declares a `createFileRoute(...)` path. The generated graph lives in `src/routeTree.gen.ts`.

Never hand-edit the generated file. Add or rename route source files and let TanStack regenerate it through the dev/build process.

## Root shell

`src/routes/__root.tsx` owns:

- HTML document structure
- metadata and font links
- global stylesheet link
- React Query provider
- site header/footer
- global Ask widget
- error reporter
- theme initialization
- 404 and route error components

## Public routes

- `/` Home
- `/about`, `/privacy`, `/terms`
- `/auth`
- `/launches`
- `/tracker`, `/tracker/:noradId`
- `/mars`
- `/roman`
- `/deepspace`, `/deepspace/:objectId`
- `/sky`, `/conditions`, `/weather`, `/neo`, `/apod`
- `/flow`
- `/engineering` redirects to Academy resources
- `/research` and `/resources` redirect/compatibility routes

## Authenticated route group

`src/routes/_authenticated/route.tsx` is a pathless layout. It checks whether the destination starts with:

- `/academy`
- `/settings`
- `/ask`
- `/admin`

Other routes under the same group may remain public because `requiresAuth()` explicitly allows them.

## Academy routes

- `/academy`
- `/academy/desk`
- `/academy/practice`
- `/academy/progress`
- `/academy/quiz`
- `/academy/settings`
- `/academy/shelf`
- `/academy/workspaces`
- `/academy/books/:bookId`
- `/academy/flashcards/:workspaceId`
- `/academy/workspace/:workspaceId`

## API routes

API route files live in `src/routes/api/`:

- `/api/ask`
- `/api/daily-plan`
- `/api/quiz`
- `/api/public/ingest`
- `/api/public/refresh`
- `/api/public/refresh-news`

API handlers must verify authorization and validate request shape independently. Do not rely only on UI checks.

## Adding a route

1. Create a route file in `src/routes/` using the existing URL convention.
2. Keep the route thin: loader/query setup plus component composition.
3. Place UI in `src/components/<area>/`.
4. Add server/RPC calls through `src/lib/rpc/` or server handlers.
5. Run the router build so `routeTree.gen.ts` regenerates.
6. Update route documentation if a public URL, redirect, or auth boundary changes.

## Adding a redirect route

Prefer explicit `beforeLoad` redirects for legacy URLs.

Preserve:

- query parameters relevant to the destination
- stable public aliases
- `replace: true` for compatibility redirects

## Route safety checks

Before shipping:

- the route path matches the intended public URL
- dynamic parameters are validated
- authenticated routes redirect unauthenticated users to `/auth`
- server handlers reject unauthorized requests
- loader failures are covered by pending/error components
- generated route types compile
