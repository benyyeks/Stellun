// Official-domain web snippets for Stellun AI. Server only.
// Prefer SerpAPI when SERPAPI_API_KEY (or SERP_API_KEY / SERPAPI_KEY) is set.
// Fall back to DuckDuckGo HTML only when SerpAPI is unavailable or returns nothing.
// Host filtering and formatting live in ask-sources / serpapi modules.

import { ASK_LIMITS } from "@/lib/domain/ask-policy";
import {
  buildOfficialQuery,
  filterOfficialResults,
  formatSnippets,
  parseSearchHtml,
} from "@/lib/domain/ask-sources";
import {
  formatWebResearchContext,
  searchSerpApi,
} from "@/lib/serpapi.server";

type CacheEntry = { at: number; text: string };
const cache = new Map<string, CacheEntry>();

/** Cap search so the Worker still has time for the model. */
const SEARCH_BUDGET_MS = 7000;

function cacheKey(question: string): string {
  return question.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 160);
}

async function withBudget<T>(ms: number, work: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await Promise.race([
      work(),
      new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
    ]);
  } catch {
    return fallback;
  }
}

/** DuckDuckGo HTML scrape (no API key). Last-resort fallback. */
async function fetchDuckDuckGoSnippets(question: string): Promise<string> {
  const url =
    "https://html.duckduckgo.com/html/?q=" +
    encodeURIComponent(buildOfficialQuery(question));
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      headers: {
        "User-Agent": "STELLUN-SpaceIntelligence/1.0 (https://stellun.space)",
      },
    });
    if (!res.ok) return "";
    const html = await res.text();
    return formatSnippets(filterOfficialResults(parseSearchHtml(html)));
  } catch {
    return "";
  }
}

async function fetchOfficialSnippets(question: string): Promise<string> {
  // 1) SerpAPI when configured.
  try {
    const serp = await searchSerpApi(question);
    if (serp.length > 0) {
      const text = formatWebResearchContext(serp);
      if (text) {
        console.info("[stellun] search: SerpAPI hits=", serp.length);
        return text;
      }
    }
  } catch (err) {
    console.warn("[stellun] search: SerpAPI error", err);
  }

  // 2) Free HTML fallback.
  const ddg = await fetchDuckDuckGoSnippets(question);
  if (ddg) {
    console.info("[stellun] search: DuckDuckGo fallback used");
    return ddg;
  }

  console.warn("[stellun] search: no official-domain results for", question.slice(0, 80));
  return "";
}

/**
 * Snippets from official domains for this question. Results, including an
 * empty result, are reused for a short time so repeat questions cost nothing.
 * Always resolves within SEARCH_BUDGET_MS so the model call is not starved.
 */
export async function officialDomainSearch(question: string): Promise<string> {
  const key = cacheKey(question);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ASK_LIMITS.searchCacheMs) return hit.text;

  const text = await withBudget(SEARCH_BUDGET_MS, () => fetchOfficialSnippets(question), "");

  if (cache.size >= ASK_LIMITS.maxSearchCacheEntries) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { at: Date.now(), text });
  return text;
}
