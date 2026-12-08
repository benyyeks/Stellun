# Auth and routes

## Public (no login required)

Examples: `/`, `/launches`, `/tracker`, `/sky`, `/weather`, `/flow`, `/about`, `/privacy`, `/terms`, `/auth`, deep space and mars browse routes.

## Authenticated (`src/routes/_authenticated/`)

- Academy (`/academy/*`)
- Ask STELLUN (`/ask`)
- Settings
- Research / resources (as routed)
- Admin (`/admin`) — also requires admin role in Supabase

## Product rule

Explorers that do not need per-user storage stay public. Progress, workspaces, chat history, and admin stay behind sign-in.

## Roles

Admin checks are server-side (role table / claim). Do not weaken RLS to “make it work.”

## Auth provider

Supabase Auth. Email confirmation / Resend as configured on the Supabase project.
