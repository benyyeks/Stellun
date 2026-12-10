// OpenRouter streaming for Stellun AI. Server only.
// Free models are tried first. A paid model is used only when configured.

import { ASK_LIMITS, type ModelMessage } from "@/lib/domain/ask-policy";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

/** Always tried first. No payment required. */
const FREE_MODELS = [
  "openrouter/free",
  "google/gemma-4-26b-a4b-it:free",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  "liquid/lfm-2.5-2.6b:free",
] as const;

/**
 * Optional paid model. Only used if OPENROUTER_PAID_MODEL is set and the free
 * path fails, or when OPENROUTER_PREFER_PAID=1.
 */
export function modelCandidates(): string[] {
  const paid = (process.env["OPENROUTER_PAID_MODEL"] ?? "").trim();
  const preferPaid = process.env["OPENROUTER_PREFER_PAID"] === "1";
  const free = [...FREE_MODELS];
  if (!paid) return free;
  return preferPaid ? [paid, ...free] : [...free, paid];
}

export type UpstreamResult =
  | { ok: true; body: ReadableStream<Uint8Array> }
  | { ok: false; status: number };

/**
 * Send the conversation to the first model that answers. Each request carries
 * max_tokens so one reply cannot run on. Throws on network errors and aborts.
 */
export async function openRouterStream(opts: {
  apiKey: string;
  system: string;
  messages: ModelMessage[];
  signal: AbortSignal;
  webPlugin: boolean;
  searchDomains: readonly string[];
}): Promise<UpstreamResult> {
  let lastStatus = 0;
  for (const model of modelCandidates()) {
    const body: Record<string, unknown> = {
      model,
      stream: true,
      max_tokens: ASK_LIMITS.maxOutputTokens,
      messages: [{ role: "system", content: opts.system }, ...opts.messages],
    };
    if (opts.webPlugin) {
      body["plugins"] = [
        { id: "web", max_results: 5, include_domains: [...opts.searchDomains] },
      ];
    }

    let upstream: Response;
    try {
      upstream = await fetch(OPENROUTER_URL, {
        method: "POST",
        signal: opts.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + opts.apiKey,
          "HTTP-Referer": "https://stellun.space",
          "X-OpenRouter-Title": "STELLUN",
        },
        body: JSON.stringify(body),
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") throw err;
      console.warn("[stellun] OpenRouter network error for", model, err);
      lastStatus = 502;
      continue;
    }

    lastStatus = upstream.status;
    if (upstream.ok && upstream.body) {
      console.info("[stellun] OpenRouter stream ok model=", model);
      return { ok: true, body: upstream.body };
    }
    if (upstream.body) void upstream.body.cancel().catch(() => {});
    console.warn("[stellun] OpenRouter status", upstream.status, "model=", model);
    // Try next free model on overload / payment / rate limit.
    if (upstream.status === 402 || upstream.status === 429 || upstream.status >= 500) {
      continue;
    }
    break;
  }
  return { ok: false, status: lastStatus || 503 };
}


/**
 * Non-streaming completion. Used when search context is present: free streaming
 * models often return an empty body, while a short non-stream call still works.
 */
export async function openRouterComplete(opts: {
  apiKey: string;
  system: string;
  messages: ModelMessage[];
  signal: AbortSignal;
  maxTokens?: number;
}): Promise<string | null> {
  const maxTokens = opts.maxTokens ?? Math.min(900, ASK_LIMITS.maxOutputTokens);
  for (const model of modelCandidates()) {
    try {
      const upstream = await fetch(OPENROUTER_URL, {
        method: "POST",
        signal: opts.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + opts.apiKey,
          "HTTP-Referer": "https://stellun.space",
          "X-OpenRouter-Title": "STELLUN",
        },
        body: JSON.stringify({
          model,
          stream: false,
          max_tokens: maxTokens,
          messages: [{ role: "system", content: opts.system }, ...opts.messages],
        }),
      });
      if (!upstream.ok) {
        console.warn("[stellun] OpenRouter complete status", upstream.status, model);
        if (upstream.status === 402 || upstream.status === 429 || upstream.status >= 500) {
          continue;
        }
        return null;
      }
      const json = (await upstream.json()) as {
        choices?: { message?: { content?: unknown } }[];
      };
      const content = json.choices?.[0]?.message?.content;
      if (typeof content === "string" && content.trim()) {
        console.info("[stellun] OpenRouter complete ok model=", model);
        return content.trim();
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") throw err;
      console.warn("[stellun] OpenRouter complete error", model, err);
    }
  }
  return null;
}

/**
 * Pass the model's text stream to the client and save the full reply when the
 * stream ends. Only the text deltas are forwarded.
 * If the model yields no text, `emptyFallback` is sent instead so the client
 * never shows a blank "No answer came back" state.
 */
export function deltaStream(
  upstream: ReadableStream<Uint8Array>,
  onFinish: (text: string) => Promise<void>,
  emptyFallback?: string,
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  let acc = "";
  let saved = false;
  const finish = async () => {
    if (saved) return;
    saved = true;
    const out = acc.trim() ? acc : (emptyFallback ?? "");
    if (out.trim()) {
      await onFinish(out).catch((e) => console.error("ask save failed", e));
    }
  };
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const reader = upstream.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let idx: number;
          while ((idx = buffer.indexOf("\n")) >= 0) {
            const line = buffer.slice(0, idx).trimEnd();
            buffer = buffer.slice(idx + 1);
            if (!line.startsWith("data:")) continue;
            const payload = line.slice(5).trim();
            if (!payload || payload === "[DONE]") continue;
            try {
              const json = JSON.parse(payload) as {
                error?: { message?: string };
                choices?: { delta?: { content?: unknown }; message?: { content?: unknown } }[];
              };
              // Some providers put the error inside a 200 stream.
              if (json.error) {
                console.warn("[stellun] OpenRouter stream error payload", json.error.message);
                continue;
              }
              const content =
                json.choices?.[0]?.delta?.content ??
                json.choices?.[0]?.message?.content;
              if (typeof content === "string" && content) {
                acc += content;
                controller.enqueue(encoder.encode(content));
              }
            } catch {
              /* partial JSON */
            }
          }
        }
        if (!acc.trim() && emptyFallback?.trim()) {
          console.warn("[stellun] empty model stream; using research fallback");
          acc = emptyFallback;
          controller.enqueue(encoder.encode(emptyFallback));
        }
        await finish();
        controller.close();
      } catch (err) {
        if (!acc.trim() && emptyFallback?.trim()) {
          try {
            acc = emptyFallback;
            controller.enqueue(encoder.encode(emptyFallback));
          } catch {
            /* controller may already be closed */
          }
        }
        await finish();
        controller.error(err);
      }
    },
    async cancel() {
      await finish();
      void upstream.cancel().catch(() => {});
    },
  });
}
