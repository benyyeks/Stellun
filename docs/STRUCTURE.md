# STELLUN source layout

## Hard rule (TanStack Start)

Do **not** put modules under a path matching `**/server/**`.
Client routes import `createServerFn` modules; TanStack blocks any `server/` folder path in the client graph.

Use instead:

| Kind | Location |
|------|----------|
| `createServerFn` (RPC) | `src/lib/rpc/*.functions.ts` |
| True server-only helpers | `src/lib/*.server.ts` |
| Browser helpers | `src/lib/client/` |
| Wind tunnel math/UI data | `src/lib/flow/` |
| Domain maps (missions, sats) | `src/lib/domain/` |

## Styles

Keep **one** stylesheet (`src/styles.css`) until a deliberate split is tested.
Do not create `src/styles/*.css` partials without verifying every page in light/dark and mobile.

## Routes

TanStack file routes only under `src/routes/`. Page files stay thin; UI lives in `src/components/`.

## Flow geometry

Airfoil rotation and profile polylines live only in `src/lib/flow/geometry.ts`.
`src/lib/domain/geometry.ts` re-exports that module — do not duplicate rotate math.
Positive angle of attack pitches the leading edge **up**.
