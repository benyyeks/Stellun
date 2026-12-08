# Testing and release

Use this guide with `TESTING.md` and `BUILD_AND_DEPLOYMENT.md`.

## Before merge

- Run a production build.
- Run lint.
- Run available tests.
- Verify route generation did not add unintended routes.
- Verify CSS entry and theme behavior.
- Verify Supabase migrations and RLS when data changed.
- Review environment variable changes.

## Before production

- Confirm production secrets are configured.
- Confirm workflow secrets are configured.
- Confirm migrations are applied.
- Test public and authenticated routes.
- Test the changed feature on a phone and desktop.
- Review error and loading states.

## Release evidence

A completed change should record:

- build outcome
- lint outcome
- test outcome
- manual smoke routes
- migration or environment changes
- screenshots for significant UI changes

## Rollback

- Preserve public routes and compatibility redirects.
- Do not force-push Lovable-connected history.
- Keep migrations additive where possible.
- Avoid destructive cache/feed contracts during live deployment.
