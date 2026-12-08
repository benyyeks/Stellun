# Environment variables

Do not commit values. Set them on Cloudflare (app) and GitHub Actions (cron).

## Public (Vite / client)

| Name | Purpose |
|------|---------|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` (or anon key) | RLS-limited browser access |
| Optional hCaptcha site key | Auth UI if enabled |

## Server / Worker

| Name | Purpose |
|------|---------|
| Supabase service role (if used server-side) | Privileged writes |
| `STELLUN_CRON_SECRET` (legacy alias may exist) | Protects refresh endpoints |
| NASA API key | APOD, DONKI, NeoWs |
| OpenRouter / AI provider keys | Ask STELLUN / plan generation |
| Resend or mail provider | Auth email / feedback if configured |
| Launch Library token | Only if used server-side after rate-limit recovery |
| `SERPAPI_API_KEY` | Server-only SerpAPI key used for trusted-domain web research from Stellun AI; never expose in a `VITE_*` variable |

## GitHub Actions

| Name | Purpose |
|------|---------|
| `STELLUN_CRON_SECRET` | Same value as Worker |
| `STELLUN_SITE_URL` | `https://stellun.space` |

Grep `process.env` and `import.meta.env` when renaming; keep aliases until all call sites are updated.
