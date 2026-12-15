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

All styles live under `src/styles/`. `index.css` imports `layout.css` (original cascade), then any verified area patches such as `flow-run-and-compare-plot.css`. Keep CSS split work incremental and verify every affected page before activating additional area stylesheets.

## Routes

TanStack file routes only under `src/routes/`. Page files stay thin; UI lives in `src/components/`.

## Flow geometry

Airfoil rotation and profile polylines live only in `src/lib/flow/geometry.ts`.
`src/lib/domain/geometry.ts` re-exports that module — do not duplicate rotate math.
Positive angle of attack pitches the leading edge **up**.

## Team navigation

See `docs/team/REPOSITORY_MAP.md` and `docs/team/SOURCE_MAP.md` for detailed codebase navigation.
