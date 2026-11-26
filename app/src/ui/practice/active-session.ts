/** The typing session on screen, for app-level shortcuts (hint, submit). */
import type { TypingSession } from "../../editor/session.ts";

let active: TypingSession | null = null;

export function setActiveSession(s: TypingSession | null): void {
  active = s;
}

export function activeSession(): TypingSession | null {
  return active;
}
