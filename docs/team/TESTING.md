# Testing and verification

## Existing test areas

Tests currently include:

- `tests/catalog.test.ts`
- `tests/daily-plan.test.ts`

Run repository tests using the project’s configured test runner or package scripts if available.

## Required checks

At minimum, run:

```bash
bun run build
bun run lint
```

or their npm equivalents.

## Route smoke test

Public routes:

- `/`
- `/launches`
- `/tracker`
- `/tracker/25544` or a known NORAD ID
- `/mars`
- `/roman`
- `/deepspace`
- `/sky`
- `/weather`
- `/flow`
- `/about`
- `/privacy`
- `/terms`

Authenticated routes:

- `/auth`
- `/academy`
- `/academy/workspaces`
- `/ask`
- `/settings`
- `/admin`

Verify signed-out redirects and signed-in access.

## Feature verification

### Tracker

- group tabs
- search
- favorites
- compare state
- detail page
- observer location
- passes
- fullscreen controls
- multi-compare persistence

### Mars

- surface map frame remains fixed during zoom
- wheel/touch zoom is cursor-anchored
- rover pins and tracks remain synchronized
- outer frame does not move or resize

### Academy

- workspace persistence
- study handoff through session storage
- upload metadata local handling
- blob URL cleanup
- Ask requests never claim unread-file access
- reader/highlights/page controls
- flashcards and quiz state

### Ask

- saved history behavior
- cancel/stop behavior
- retry behavior
- references and notes
- mobile composer and thread layout
- authenticated streaming endpoint

### Flow

- AoA sign and leading-edge pitch remain correct
- geometry has one source of truth
- chart and plot controls remain stable
- import/export behavior
- mobile and desktop rendering

## CSS verification

- active `src/styles/index.css` loads
- exact original cascade remains stable until intentional split work
- no horizontal overflow
- fixed header clearance
- mobile drawers and panels
- light/dark/system themes
- prefixed or scoped new rules

## Backend verification

- server-function auth
- refresh endpoint secret checks
- cache freshness
- Supabase RLS
- admin role checks
- feed failure containment
- API input validation
- security headers

## Evidence for a merge

A merge or production commit should include:

- build result
- lint result
- tests run
- routes/features manually smoke-tested
- migration or environment changes documented
- screenshots for significant visual changes
