# Environment variables

Do not commit values. Set them on Cloudflare (app) and GitHub Actions (cron).

## Public (Vite / client)

| Name | Purpose |
|------|---------|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` or anon key | RLS-limited browser access |
| Optional hCaptcha site key | Auth UI if enabled |

## Server / Worker

| Name | Purpose |
|------|---------|
| Supabase service role (if used server-side) | Privileged writes |
| `STELLUN_CRON_SECRET` / `LOVABLE_CRON_SECRET` | Protects refresh endpoints |
| NASA API key | APOD, DONKI, NeoWs server fetches |
| OpenRouter or AI provider keys | Ask STELLUN / plan generation |
| Resend or mail provider | Auth email / feedback if configured |
| Launch Library token | Only if used server-side after rate-limit recovery |

## GitHub Actions

| Name | Purpose |
|------|---------|
| `STELLUN_CRON_SECRET` | Same value as Worker |
| `STELLUN_SITE_URL` | `https://stellun.space` (no trailing slash issues) |

Exact names in code may use legacy aliases; grep `process.env` and `import.meta.env` when in doubt and keep aliases until all call sites are updated.
