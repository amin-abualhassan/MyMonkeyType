/**
 * `window.__mmt`: a dev-only handle for the e2e tests (absent in builds).
 * Tests read the live session's state, timings and editor through it.
 */
import type { TypingSession } from "../editor/session.ts";

export type DevHandle = {
  session: TypingSession | null;
  /** increments for every new session, so tests can wait for a fresh one */
  sessionCount: number;
  /** ms from navigation start until the latest editor was ready */
  readyMs: number | null;
};

export const devHandle: DevHandle = {
  session: null,
  sessionCount: 0,
  readyMs: null,
};

if (import.meta.env.DEV && typeof window !== "undefined") {
  (window as unknown as { __mmt: DevHandle }).__mmt = devHandle;
}
