# SerpAPI setup (Stellun AI web research)

Spelling: **SerpAPI** (serpapi.com), not "Serpi".

## Cloudflare env (Workers / Pages secrets)

| Variable | Where | Notes |
|----------|--------|--------|
| `SERPAPI_API_KEY` | Cloudflare secret | Server only. Never `VITE_*`. |
| `OPENROUTER_API_KEY` | Cloudflare secret | Free models work at $0; optional paid model via `OPENROUTER_PAID_MODEL`. |

## Behaviour

1. Live STELLUN cache (ISS, Kp, launches, …) is always preferred.
2. If the question needs more than live feeds, the server calls SerpAPI with **trusted domains only** (NASA, ESA, NOAA, FAA, …).
3. Results are injected into the system prompt for the model.
4. If every OpenRouter model fails (no credit / rate limit), Stellun returns the SerpAPI source notes as a plain-text fallback so the user is not stuck with a blank error.

## Scope

Research is still limited to astronomy, aerospace, aviation, and supporting STEM. Off-topic questions are refused by the system prompt regardless of search hits.
