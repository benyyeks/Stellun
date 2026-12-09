export type WebResearchSource = {
  title: string;
  url: string;
  snippet: string;
  source?: string | undefined;
  date?: string | undefined;
};

const MAX_RESULTS = 5;
const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { expiresAt: number; results: WebResearchSource[] }>();

const TRUSTED_DOMAINS = [
  "nasa.gov",
  "jpl.nasa.gov",
  "esa.int",
  "faa.gov",
  "icao.int",
  "noaa.gov",
  "nws.noaa.gov",
  "swpc.noaa.gov",
  "celestrak.org",
  "iaaweb.org",
  "iau.org",
  "isro.gov.in",
  "isrospacecraft.gov.in",
  "jaxa.jp",
  "cnsa.gov.cn",
  "easa.europa.eu",
  "cern.ch",
  "mit.edu",
] as const;

function hostnameAllowed(url: string): boolean {
  try {
    const hostname = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    return TRUSTED_DOMAINS.some((domain) =>
      hostname === domain || hostname.endsWith(`.${domain}`),
    );
  } catch {
    return false;
  }
}

function cleanText(value: unknown, max: number): string {
  return typeof value === "string"
    ? value.replace(/\s+/g, " ").trim().slice(0, max)
    : "";
}

export async function searchSerpApi(query: string): Promise<WebResearchSource[]> {
  const apiKey = (process.env["SERPAPI_API_KEY"] ?? "").trim();
  if (!apiKey) return [];

  const q = cleanText(query, 500);
  if (!q) return [];

  const cacheKey = q.toLowerCase();
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.results;

  // Prefer official agencies. Cap the OR list so the query stays under Google limits.
  const domainQuery = TRUSTED_DOMAINS
    .slice(0, 14)
    .map((domain) => `site:${domain}`)
    .join(" OR ");

  const url = new URL("https://serpapi.com/search.json");
  url.searchParams.set("engine", "google");
  url.searchParams.set("q", `${q} (${domainQuery})`);
  url.searchParams.set("num", String(MAX_RESULTS));
  url.searchParams.set("api_key", apiKey);

  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": "STELLUN-SpaceIntelligence/1.0" },
    });
    if (!response.ok) return [];

    const payload = (await response.json()) as {
      organic_results?: Array<{
        title?: unknown;
        link?: unknown;
        snippet?: unknown;
        source?: unknown;
        date?: unknown;
      }>;
    };

    const results = (payload.organic_results ?? [])
      .map((result) => ({
        title: cleanText(result.title, 180),
        url: cleanText(result.link, 800),
        snippet: cleanText(result.snippet, 500),
        source: cleanText(result.source, 100) || undefined,
        date: cleanText(result.date, 80) || undefined,
      }))
      .filter((result) => result.title && result.url && hostnameAllowed(result.url))
      .slice(0, MAX_RESULTS);

    cache.set(cacheKey, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      results,
    });
    return results;
  } catch {
    return [];
  }
}

export function formatWebResearchContext(results: WebResearchSource[]): string {
  if (results.length === 0) return "";

  const lines = [
    "External research results (independent web evidence. Every factual claim must use the matching result and source link below):",
  ];

  results.forEach((result, index) => {
    const number = index + 1;
    const meta = [result.source, result.date].filter(Boolean).join(" · ");
    lines.push(
      `[${number}] ${result.title}` +
        (meta ? ` (${meta})` : "") +
        `\nURL: ${result.url}` +
        (result.snippet ? `\nSnippet: ${result.snippet}` : ""),
    );
  });

  return lines.join("\n\n");
}
