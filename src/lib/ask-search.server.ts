// Official-domain web snippets for Stellun AI. Server only.
// Fetch and cache here. Parsing, host filtering, and formatting are in
// src/lib/domain/ask-sources.ts so they can be tested without network access.

import { ASK_LIMITS } from "@/lib/domain/ask-policy";
import {
  buildOfficialQuery,
  filterOfficialResults,
  formatSnippets,
  parseSearchHtml,
} from "@/lib/domain/ask-sources";

type CacheEntry = { at: number; text: string };
const cache = new Map<string, CacheEntry>();

function cacheKey(question: string): string {
  return question.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 160);
}

async function fetchOfficialSnippets(question: string): Promise<string> {
  const url =
    "https://html.duckduckgo.com/html/?q=" +
    encodeURIComponent(buildOfficialQuery(question));
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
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

/**
 * Snippets from official domains for this question. Results, including an
 * empty result, are reused for a short time so repeat questions cost nothing.
 */
export async function officialDomainSearch(question: string): Promise<string> {
  const key = cacheKey(question);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ASK_LIMITS.searchCacheMs) return hit.text;

  const text = await fetchOfficialSnippets(question);

  if (cache.size >= ASK_LIMITS.maxSearchCacheEntries) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { at: Date.now(), text });
  return text;
}
