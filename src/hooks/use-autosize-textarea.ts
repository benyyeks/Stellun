/**
 * Composer helpers for the Stellun AI chat (page and widget).
 * - The textarea grows with its content up to maxLines (default 4), then scrolls.
 * - Enter sends on desktop and Shift+Enter adds a line. On touch devices Enter adds a line and the Send button sends.
 */
import { useLayoutEffect, type KeyboardEvent, type RefObject } from "react";

const DEFAULT_MAX_LINES = 4;

export function useAutosizeTextarea(
  ref: RefObject<HTMLTextAreaElement | null>,
  value: string,
  maxLines: number = DEFAULT_MAX_LINES,
): void {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    const style = window.getComputedStyle(el);
    const lineHeight = parseFloat(style.lineHeight) || 20;
    const pad =
      (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
    const maxH = lineHeight * Math.max(1, maxLines) + pad;
    const next = Math.min(el.scrollHeight, maxH);
    el.style.height = `${next}px`;
    el.style.overflowY = el.scrollHeight > maxH + 1 ? "auto" : "hidden";
  }, [ref, value, maxLines]);
}

/** True when the primary pointer is a finger (no hardware keyboard by default). */
export function isCoarsePointer(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches
  );
}

/** Whether this key press should send the message. */
export function composerEnterSends(e: KeyboardEvent<HTMLTextAreaElement>): boolean {
  return e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !isCoarsePointer();
}
