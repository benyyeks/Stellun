// Stellun AI: streaming study assistant (POST /api/ask).
//
// Request order, cheapest first:
//   1. Key, caller identity, per-user rate limit, body shape.
//   2. Scope gate (no model call): refuses injection, secrets, malware,
//      shell and SQL, and whole-app requests with the fixed refusal line.
//   3. Live STELLUN context and, only when needed, official-domain snippets.
//   4. Model call with a system prompt, a history window, and an output cap.
//
// Logic lives in src/lib/domain/ask (pure) and src/lib/ask-*.server.ts.
import { createFileRoute } from "@tanstack/react-router";
import {
  checkQuestion,
  extractNoradFromText,
  needsExternalSearch,
  parseAskRequest,
  REFUSAL_LINE,
} from "@/lib/domain/ask-policy";
import { buildSystemPrompt } from "@/lib/domain/ask-prompt";
import { OFFICIAL_DOMAINS } from "@/lib/domain/ask-sources";
import { overLimit, verifyCaller } from "@/lib/ask-auth.server";
import { liveContext, objectContextFromNorad } from "@/lib/ask-context.server";
import { officialDomainSearch } from "@/lib/ask-search.server";
import {
  deltaStream,
  openRouterStream,
  type UpstreamResult,
} from "@/lib/ask-upstream.server";

/** The fixed refusal, sent as plain text with no model call. */
function refusalReply(): Response {
  return new Response(REFUSAL_LINE, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

/** Map a failed upstream status to the error the client shows. */
function upstreamError(status: number): Response {
  if (status === 402) {
    return Response.json(
      {
        error: "free_model_unavailable",
        message:
          "Stellun AI could not reach an available model right now. Try again in a few minutes.",
      },
      { status: 402 },
    );
  }
  if (status === 429) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }
  if (status === 401 || status === 403) {
    return Response.json({ error: "assistant_unavailable" }, { status });
  }
  return Response.json({ error: "assistant_unavailable" }, { status: 503 });
}


/** Keep research short so free models still stream a normal answer. */
function compactResearchForModel(block: string, maxChars = 2200): string {
  const trimmed = block.trim();
  if (!trimmed) return "";
  if (trimmed.length <= maxChars) return trimmed;
  return trimmed.slice(0, maxChars).trimEnd() + "\n\n[Further hits truncated for the model.]";
}

/**
 * User-facing layout when search succeeded but the language model did not
 * stream text. Prefer this over "model failed" wording.
 */
function formatResearchAnswer(block: string): string {
  const body = block
    .replace(/^External research results[^\n]*\n*/i, "")
    .replace(/^Official-domain snippets[^\n]*\n*/i, "")
    .trim();
  return [
    "Here is what official sources returned for your question.",
    "",
    body,
    "",
    "Sources are listed above. Ask a follow-up if you want any point explained in more detail.",
  ].join("\n");
}

export const Route = createFileRoute("/api/ask")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env["OPENROUTER_API_KEY"];
        if (!apiKey) {
          return Response.json({ error: "assistant_unavailable" }, { status: 503 });
        }

        const userId = await verifyCaller(request);
        if (!userId) {
          return Response.json({ error: "unauthorized" }, { status: 401 });
        }
        if (overLimit(userId)) {
          return Response.json({ error: "rate_limited" }, { status: 429 });
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ error: "bad_request" }, { status: 400 });
        }
        const parsed = parseAskRequest(raw);
        if (!parsed) {
          return Response.json({ error: "bad_request" }, { status: 400 });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        let conversationId: string | null = null;
        if (parsed.conversationId) {
          const { data: conv } = await supabaseAdmin
            .from("ask_conversations")
            .select("id")
            .eq("id", parsed.conversationId)
            .eq("user_id", userId)
            .maybeSingle();
          if (conv) conversationId = conv.id;
        }

        const save = async (text: string) => {
          if (!conversationId) return;
          await supabaseAdmin.from("ask_messages").insert({
            conversation_id: conversationId,
            user_id: userId,
            role: "assistant",
            content: text.slice(0, 20000),
          });
          await supabaseAdmin
            .from("ask_conversations")
            .update({ updated_at: new Date().toISOString() })
            .eq("id", conversationId);
        };

        // Scope gate. Runs before any context lookup, search, or model call.
        const verdict = checkQuestion(parsed.latestUser, parsed.earlierUser);
        if (verdict.action === "refuse") {
          // Logs the reason only, never the question text.
          console.info("ask: refused before model:", verdict.reason);
          if (conversationId) {
            await save(REFUSAL_LINE).catch((e) => console.error("ask save failed", e));
          }
          return refusalReply();
        }

        const noradId = parsed.noradId || extractNoradFromText(parsed.latestUser);
        let context = await liveContext();
        if (noradId) {
          const objectBlock = await objectContextFromNorad(noradId);
          if (objectBlock) context = context + "\n\n" + objectBlock;
        }

        const needsWeb = needsExternalSearch(parsed.latestUser);
        console.info(
          "[stellun] ask needsWeb=",
          needsWeb,
          "q=",
          parsed.latestUser.slice(0, 80),
        );

        let researchBlock = "";
        if (needsWeb) {
          try {
            researchBlock = await officialDomainSearch(parsed.latestUser);
            if (researchBlock) {
              // Compact copy for the model only — full block kept for user fallback.
              context = context + "\n\n" + compactResearchForModel(researchBlock);
              console.info(
                "[stellun] ask research chars=",
                researchBlock.length,
                "modelChars=",
                Math.min(researchBlock.length, 2200),
              );
            } else {
              console.warn("[stellun] ask research empty");
            }
          } catch (err) {
            console.warn("[stellun] ask research failed", err);
          }
        }

        const system = buildSystemPrompt(
          parsed.mode,
          context,
          parsed.book,
          verdict.scopeHint,
        );

        // Prefer a clean source layout over "model failed" when search worked.
        const researchFallback = () => {
          if (researchBlock.trim()) {
            return formatResearchAnswer(researchBlock);
          }
          return (
            "Stellun AI could not reach a language model right now. " +
            "Retry the same question in a minute, or open Launches and Mission Intelligence for live STELLUN data."
          );
        };

        // The paid web plugin is used only when enabled and search is needed.
        const webPlugin = process.env["OPENROUTER_WEB_PLUGIN"] === "1" && needsWeb;

        let result: UpstreamResult;
        try {
          result = await openRouterStream({
            apiKey,
            system,
            messages: parsed.messages,
            signal: request.signal,
            webPlugin,
            searchDomains: OFFICIAL_DOMAINS,
          });
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") {
            return new Response(null, { status: 499 });
          }
          console.warn("[stellun] openRouterStream threw", err);
          const text = researchFallback();
          await save(text).catch(() => {});
          return new Response(text, {
            headers: {
              "content-type": "text/plain; charset=utf-8",
              "cache-control": "no-store",
              "X-Stellun-Mode": "research-fallback",
            },
          });
        }

        if (!result.ok) {
          console.warn("[stellun] openRouterStream not ok status=", result.status);
          const text = researchFallback();
          await save(text).catch(() => {});
          return new Response(text, {
            headers: {
              "content-type": "text/plain; charset=utf-8",
              "cache-control": "no-store",
              "X-Stellun-Mode": "research-fallback",
            },
          });
        }

        return new Response(
          deltaStream(result.body, save, researchFallback()),
          {
            headers: {
              "content-type": "text/plain; charset=utf-8",
              "cache-control": "no-store",
            },
          },
        );
      },
    },
  },
});
