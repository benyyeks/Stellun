# Project Overview

## Purpose

STELLUN is a learning and space-intelligence platform for astronomy, aviation, aerospace, and STEM. It combines public educational tools with persistent Academy study features and authenticated AI assistance.

The deployed application is a TanStack Start application running on Cloudflare Workers and using Supabase for authentication, database storage, and row-level security.

## Main Product Areas

### Public Explorers

Public tools do not require an account:

- Landing page and news
- Launches and launch archive
- Satellite tracker
- Deep-space objects
- Sky tonight and observing conditions
- Weather and space weather
- Mars mission information
- Nancy Grace Roman Space Telescope
- Mission intelligence
- 2D wind-tunnel Flow lab
- Astronomy Picture of the Day
- NEO and asteroid information

### Academy

Academy features are authenticated and user-focused:

- Personal dashboard and progress
- Course and discipline tracking
- Study workspaces
- Book library and reading
- PDF, Word, and PowerPoint reading workflows
- Highlights and notes
- Flashcards
- Daily plans
- Homework and quizzes
- Practice activities

### Ask STELLUN

Ask STELLUN provides authenticated chat. It can use study context and selected excerpts while respecting available local or server-side context. It must not claim access to unread or local files.

### Administration

The admin area is restricted to protected admin users and email allowlisting. It provides:

- Registered feed diagnostics
- Manual refresh operations
- Feedback and suggestion status
- Client error events
- Error resolution state

## Runtime Architecture

```text
Browser / Mobile
    |
    | TanStack pages, components, Supabase Auth
    v
Cloudflare Worker
    |  SSR and API routes
    |  createServerFn RPC boundaries
    v
Supabase
    |  Auth, PostgreSQL, Storage, RLS
    v
Public data feeds
    |  Read through server refresh jobs or stored cache
    v
GitHub Actions / Admin refresh operations
```

GitHub Actions and admin operations refresh upstream feeds. Normal page visitors primarily read stored Supabase data instead of calling external providers directly.

## Technology Summary

| Concern | Technology |
|---|---|
| UI framework | React 19 |
| Routing / SSR | TanStack Start and TanStack Router |
| Build tool | Vite 8 |
| Data state | TanStack Query |
| Database and auth | Supabase |
| Deployment | Cloudflare Workers through Nitro |
| Scheduled refresh | GitHub Actions |
| 3D and graphics | React Three Fiber, Three.js, SVG/Canvas |
| Documents | PDF.js and local document readers |
| Styling | CSS under `src/styles/` |

## Source Principles

- File routes define URLs and remain thin.
- UI components are organized by product area.
- Browser storage and Supabase browser writes are separated from server-only logic.
- Server RPC modules and server-only implementations have explicit locations.
- Public routes should remain usable without account state.
- Generated route and database files are not hand-edited.

## Common Entry Points

- Application shell: `src/routes/__root.tsx`
- Browser router: `src/router.tsx`
- Worker entry: `src/server.ts`
- Server middleware: `src/start.ts`
- Route tree: `src/routeTree.gen.ts`
- Global CSS entry: `src/styles/index.css`
- Supabase browser client: `src/integrations/supabase/client.ts`
- Supabase server auth middleware: `src/integrations/supabase/auth-middleware.ts`
