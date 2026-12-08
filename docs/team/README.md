# STELLUN Team Documentation

This folder is the practical entry point for developers joining the STELLUN repository. Start here, then open the role-specific guide that matches the work you will perform.

## Start Here

1. Read the [Project Overview](PROJECT_OVERVIEW.md).
2. Review the [Source Map](SOURCE_MAP.md).
3. Choose a role guide:
   - [Frontend Handover](FRONTEND_HANDOVER.md)
   - [Backend Handover](BACKEND_HANDOVER.md)
4. Before changing code, read [Development Workflow](DEVELOPMENT_WORKFLOW.md).
5. Use the focused references for routes, data, authentication, feeds, environment variables, and deployment.

## Core References

- [Project Overview](PROJECT_OVERVIEW.md)
- [Source Map](SOURCE_MAP.md)
- [Frontend Handover](FRONTEND_HANDOVER.md)
- [Backend Handover](BACKEND_HANDOVER.md)
- [Development Workflow](DEVELOPMENT_WORKFLOW.md)
- [Routing and Pages](ROUTING.md)
- [Data and State Flow](DATA_FLOWS.md)
- [Testing and Release](TESTING_AND_RELEASE.md)

## Existing Technical Documents

- [Architecture](../ARCHITECTURE.md)
- [Source Structure](../STRUCTURE.md)
- [Authentication](../AUTH.md)
- [Environment Variables](../ENV.md)
- [Feed Refreshes](../FEEDS.md)
- [General Handover](../HANDOVER.md)
- [Path Map](../PATH_MAP.md)
- [Contributing](../../CONTRIBUTING.md)

## Project at a Glance

| Area | Purpose |
|---|---|
| Public explorers | Astronomy, launches, tracker, sky, weather, Mars, Roman mission, and Flow lab |
| Academy | Courses, daily plans, study workspaces, books, highlights, flashcards, and quizzes |
| Ask STELLUN | Authenticated AI chat with saved history and study context |
| Administration | Feed diagnostics, refresh controls, suggestions, and error events |
| Data layer | Supabase persistence, RPC server functions, and scheduled upstream refresh jobs |

## Hard Rules

- Never put modules under `src/lib/server/`.
- Routes stay under `src/routes/`; `src/routeTree.gen.ts` is generated.
- UI belongs in `src/components/<area>/`.
- Browser-only helpers belong in `src/lib/client/`.
- Domain calculations belong in `src/lib/domain/` or feature folders.
- Server-only helpers use `src/lib/*.server.ts`.
- `createServerFn` RPC modules belong in `src/lib/rpc/`.
- Preserve public URLs and route names unless migration is explicitly planned.
- Do not expose upstream API secrets in browser code.
- Test home, auth, tracker, launches, one Academy route, and Flow when touching shared behavior.
