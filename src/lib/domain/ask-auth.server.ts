// Caller identity and per-user rate limit for /api/ask. Server only.
// The Supabase token is checked against the auth endpoint. Nothing is stored.

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 12;
const recent = new Map<string, number[]>();

/** Records one request for the user. True when the user is over the limit. */
export function overLimit(userId: string): boolean {
  const now = Date.now();
  const hits = (recent.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  hits.push(now);
  recent.set(userId, hits);
  if (recent.size > 5000) {
    for (const [key, times] of recent) {
      if (!times.some((t) => now - t < WINDOW_MS)) recent.delete(key);
    }
  }
  return hits.length > MAX_PER_WINDOW;
}

/** The signed-in user's id from a bearer token, or null. */
export async function verifyCaller(request: Request): Promise<string | null> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.toLowerCase().startsWith("bearer ")
    ? header.slice(7).trim()
    : "";
  if (!token || token.length > 4000) return null;
  const url = process.env["SUPABASE_URL"];
  const key =
    process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["SUPABASE_ANON_KEY"];
  if (!url || !key) return null;
  try {
    const res = await fetch(url + "/auth/v1/user", {
      headers: { apikey: key, authorization: "Bearer " + token },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { id?: unknown };
    return typeof body.id === "string" ? body.id : null;
  } catch {
    return null;
  }
}
