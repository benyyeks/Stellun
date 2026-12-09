export type WebResearchSource = {
  title: string;
  url: string;
  snippet: string;
  source?: string | undefined;
  date?: string | undefined;
};

const MAX_RESULTS = 6;
const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { expiresAt: number; results: WebResearchSource[] }>();

/** Hosts we will show to the model. Everything else is dropped. */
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
  "jaxa.jp",
  "easa.europa.eu",
  "cern.ch",
  "mit.edu",
  "spacex.com",
  "esa.int",
] as const;

function hostnameAllowed(url: string): boolean {
  try {
    const hostname = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    return TRUSTED_DOMAINS.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`),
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

function mapResults(
  organic: Array<{
    title?: unknown;
    link?: unknown;
    snippet?: unknown;
    source?: unknown;
    date?: unknown;
  }>,
): WebResearchSource[] {
  return organic
    .map((result) => ({
      title: cleanText(result.title, 180),
      url: cleanText(result.link, 800),
      snippet: cleanText(result.snippet, 500),
      source: cleanText(result.source, 100) || undefined,
      date: cleanText(result.date, 80) || undefined,
    }))
    .filter((result) => result.title && result.url && hostnameAllowed(result.url))
    .slice(0, MAX_RESULTS);
}

async function serpRequest(apiKey: string, q: string): Promise<WebResearchSource[]> {
  const url = new URL("https://serpapi.com/search.json");
  url.searchParams.set("engine", "google");
  url.searchParams.set("q", q);
  url.searchParams.set("num", "10");
  url.searchParams.set("api_key", apiKey);

  const response = await fetch(url, {
    signal: AbortSignal.timeout(10000),
    headers: { "User-Agent": "STELLUN-SpaceIntelligence/1.0" },
  });
  if (!response.ok) {
    console.warn("[stellun] SerpAPI HTTP", response.status);
    return [];
  }
  const payload = (await response.json()) as {
    organic_results?: Array<{
      title?: unknown;
      link?: unknown;
      snippet?: unknown;
      source?: unknown;
      date?: unknown;
    }>;
  };
  return mapResults(payload.organic_results ?? []);
}

export async function searchSerpApi(query: string): Promise<WebResearchSource[]> {
  const apiKey = (
    process.env["SERPAPI_API_KEY"] ??
    process.env["SERP_API_KEY"] ??
    process.env["SERPAPI_KEY"] ??
    ""
  ).trim();
  if (!apiKey) {
    console.warn("[stellun] SERPAPI_API_KEY is not set; web research skipped");
    return [];
  }

  const q = cleanText(query, 500);
  if (!q) return [];

  const cacheKey = q.toLowerCase();
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.results;

  try {
    // Pass 1: bias toward NASA/ESA without a huge site: OR list (those often return zero hits).
    let results = await serpRequest(apiKey, `${q} site:nasa.gov OR site:esa.int OR site:jpl.nasa.gov`);
    // Pass 2: open query, then keep only trusted hostnames.
    if (results.length === 0) {
      results = await serpRequest(apiKey, q);
    }

    cache.set(cacheKey, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      results,
    });
    return results;
  } catch (err) {
    console.warn("[stellun] SerpAPI fetch error", err);
    return [];
  }
}

export function formatWebResearchContext(results: WebResearchSource[]): string {
  if (results.length === 0) return "";

  const lines = [
    "External research results (independent web evidence from trusted agencies. Use these; do not claim you cannot browse):",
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
