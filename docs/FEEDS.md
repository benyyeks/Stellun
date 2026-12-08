# Feeds

Refresh is **server-side only** (GitHub Actions cron or admin). The browser reads stored results.

## Call shape

```http
POST /api/public/refresh?slot=<slot>
Authorization: <STELLUN_CRON_SECRET>
```

## Slot families

| Family | Examples | Notes |
|--------|----------|-------|
| Stations / ISS | iss, stations | Higher-frequency ISS job |
| Catalog groups | starlink, iridium, geo, … | Staggered; heavy |
| Launches | launches, past-launches | Prefer Supabase; respect LL2 limits |
| Space weather | kp, solar wind, alerts | NOAA-related |
| NASA day | APOD, NEO, DONKI | Server-side NASA key |
| News | space news | Stored articles |
| Mars | perseverance imagery | Separate from orbital catalog |

## Admin

`/admin` shows diagnostics. Treat “green” as job completion; confirm timestamps and sample payloads after large changes.

Workflows live under `.github/workflows/`.
