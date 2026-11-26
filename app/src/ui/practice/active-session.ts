/**
 * The typing session on screen, for app-level shortcuts (hint, submit) and
 * for parts that read it directly instead of through React state (live
 * stats, §6.5: no re-renders while typing).
 */
import type { TypingSession } from "../../editor/session.ts";

let active: TypingSession | null = null;
const listeners = new Set<(s: TypingSession | null) => void>();

export function setActiveSession(s: TypingSession | null): void {
  active = s;
  for (const fn of listeners) fn(s);
}

export function activeSession(): TypingSession | null {
  return active;
}

/** Calls `fn` now and whenever the session on screen changes. */
export function watchActiveSession(
  fn: (s: TypingSession | null) => void,
): () => void {
  listeners.add(fn);
  fn(active);
  return () => listeners.delete(fn);
}
