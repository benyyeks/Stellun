/**
 * Composer helpers for the Stellun AI chat (page and widget).
 * - The textarea grows with its content. The CSS max-height caps it, after which it scrolls.
 * - Enter sends on desktop and Shift+Enter adds a line. On touch devices Enter adds a line and the Send button sends.
 */
import { useLayoutEffect, type KeyboardEvent, type RefObject } from "react";

export function useAutosizeTextarea(ref: RefObject<HTMLTextAreaElement | null>, value: string): void {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [ref, value]);
}

/** True when the primary pointer is a finger (no hardware keyboard by default). */
export function isCoarsePointer(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
}

/** Whether this key press should send the message. */
export function composerEnterSends(e: KeyboardEvent<HTMLTextAreaElement>): boolean {
  return e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !isCoarsePointer();
}
