# Local development

## Prerequisites

- Node.js compatible with the project dependency versions
- npm or Bun
- Access to the required environment variables
- A Supabase project for auth/database features
- Optional provider credentials for server-refresh testing

## Install

Using npm:

```bash
npm ci
npm run dev
```

Using Bun:

```bash
bun install
bun run dev
```

Do not mix lockfiles unless the dependency decision is intentional.

## Environment

Copy required names from `../ENV.md` into your local environment. Never commit secret values.

Minimum browser setup:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Server/setup may additionally require:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- cron secret
- provider API keys
- AI provider keys
- mail provider credentials

## Development commands

| Command | Purpose |
|---|---|
| `npm run dev` or `bun run dev` | Start Vite/TanStack development server |
| `npm run build` or `bun run build` | Production build |
| `npm run lint` or `bun run lint` | ESLint |
| `npm run format` or `bun run format` | Prettier formatting |

## Before Editing

1. Check the route or component area.
2. Read the relevant handover guide.
3. Search for existing implementations before adding duplicates.
4. Preserve the TanStack server import boundary.
5. Preserve public URLs and stored data formats.

## Theme and responsive testing

The app supports system, light, and dark display choices. Test:

- light mode
- dark mode
- system mode
- phone width
- tablet width
- desktop width
- fixed-header and fullscreen interactions

## Local auth testing

Use separate anonymous, signed-in, and admin sessions where possible.

Before testing protected routes:

- verify Supabase URL/key variables
- verify auth redirect behavior
- verify RLS policies
- verify server middleware receives bearer auth

## Build troubleshooting

If dependencies appear missing after install:

1. Remove `node_modules`.
2. Install from the repository lockfile.
3. Confirm platform-native optional packages were installed.
4. Re-run the build directly through npm/Bun rather than a partial shim.

Do not commit `node_modules/`.
