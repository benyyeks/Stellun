# Feeds

Refresh is **server-side only** (cron or admin). The browser reads stored results.

## Mechanism

- GitHub workflow `.github/workflows/stellun-feed-cron.yml` rotates slots.
- ISS: `stellun-iss-refresh.yml` (higher frequency).
- Catalog ingest / LL2 seed: separate workflows.

Call shape (conceptual):

```http
POST /api/public/refresh?slot=<slot>
Authorization: <STELLUN_CRON_SECRET>
```

## Slot families (see workflow for exact names)

| Family | Examples | Notes |
|--------|----------|-------|
| Stations / ISS | iss, stations | Frequent ISS updates |
| Catalog groups | starlink, iridium, geo, … | Heavier; staggered |
| Launches | launches, past-launches | Prefer Supabase seed; respect LL2 limits |
| Space weather | kp, solar wind, alerts | NOAA-related |
| NASA day | APOD, NEO, DONKI | Use API key server-side; moderate TTL |
| News | space news | SNAPI or stored articles |
| Mars | perseverance imagery | Separate from orbital catalog |

## Admin

- `/admin` shows diagnostics. Treat “green” as job completion; confirm timestamps and sample payloads after large changes.
