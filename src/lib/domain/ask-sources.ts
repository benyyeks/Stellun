/**
 * Official-domain search: pure parsing, host filtering, and formatting.
 * No network here. The fetch and cache live in src/lib/ask-search.server.ts.
 *
 * The site: operators in the query are only a hint to the search engine.
 * The host allowlist below is what actually decides which results are used.
 */

/** Hosts whose pages may be quoted in an answer. Subdomains are included. */
export const OFFICIAL_DOMAINS = [
  "nasa.gov",
  "jpl.nasa.gov",
  "mars.nasa.gov",
  "science.nasa.gov",
  "spaceflight.nasa.gov",
  "blogs.nasa.gov",
  "esa.int",
  "noaa.gov",
  "swpc.noaa.gov",
  "celestrak.org",
  "faa.gov",
  "icao.int",
  "isro.gov.in",
  "easa.europa.eu",
] as const;

export type RawHit = { href: string; title: string; snippet: string };
export type OfficialHit = { title: string; url: string; snippet: string };

const MAX_HITS = 5;

/** The query sent to the search engine. */
export function buildOfficialQuery(question: string): string {
  return (
    question.slice(0, 120) +
    " (site:nasa.gov OR site:esa.int OR site:noaa.gov OR site:faa.gov OR site:icao.int OR site:isro.gov.in)"
  );
}

function decodeHtml(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

function stripTags(s: string): string {
  return decodeHtml(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

/** Result links from the search page. Attribute order is not assumed. */
export function parseSearchHtml(html: string): RawHit[] {
  const hits: RawHit[] = [];
  const re = /<a\b[^>]*class="result__a"[^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null && hits.length < 15) {
    const openTag = m[0].slice(0, m[0].indexOf(">") + 1);
    const href = openTag.match(/\bhref="([^"]+)"/i)?.[1];
    const title = stripTags(m[1] ?? "");
    const after = html.slice(re.lastIndex, re.lastIndex + 2000);
    const snipRaw = after.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/(?:a|div|td)>/i)?.[1] ?? "";
    const snippet = stripTags(snipRaw).slice(0, 220);
    if (href && title) {
      hits.push({ href: decodeHtml(href), title, snippet });
    }
  }
  return hits;
}

/**
 * Turn a search-engine link into the real destination. Accepts the redirect
 * form (//duckduckgo.com/l/?uddg=...) and a plain https link.
 * Returns null for anything that is not http(s).
 */
export function decodeResultUrl(href: string): string | null {
  let candidate = href.trim();
  const uddg = candidate.match(/[?&]uddg=([^&]+)/);
  if (uddg?.[1]) {
    try {
      candidate = decodeURIComponent(uddg[1]);
    } catch {
      return null;
    }
  }
  if (candidate.startsWith("//")) candidate = "https:" + candidate;
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  return url.toString();
}

/** True when the URL's host is one of `domains`, or a subdomain of one. */
export function isOfficialHost(
  urlString: string,
  domains: readonly string[] = OFFICIAL_DOMAINS,
): boolean {
  let host: string;
  try {
    host = new URL(urlString).hostname.toLowerCase();
  } catch {
    return false;
  }
  return domains.some((d) => host === d || host.endsWith("." + d));
}

/** Keep only official-host results, in order, without duplicates. */
export function filterOfficialResults(
  hits: readonly RawHit[],
  domains: readonly string[] = OFFICIAL_DOMAINS,
): OfficialHit[] {
  const out: OfficialHit[] = [];
  const seen = new Set<string>();
  for (const hit of hits) {
    const url = decodeResultUrl(hit.href);
    if (!url || !isOfficialHost(url, domains) || seen.has(url)) continue;
    seen.add(url);
    out.push({ title: hit.title, url, snippet: hit.snippet });
    if (out.length >= MAX_HITS) break;
  }
  return out;
}

/** The text block added to the model context. Empty when there are no hits. */
export function formatSnippets(hits: readonly OfficialHit[]): string {
  if (hits.length === 0) return "";
  const lines = hits.map((h) => {
    const host = new URL(h.url).hostname;
    return "- " + h.title + " [" + host + "]" + (h.snippet ? ": " + h.snippet : "");
  });
  return (
    "Official-domain web snippets (added only because this question went beyond live STELLUN feeds):\n" +
    lines.join("\n")
  );
}
