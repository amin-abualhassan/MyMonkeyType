/**
 * `window.__mmt`: a dev-only handle for the e2e tests (absent in builds).
 * Tests read the live session's state, timings and editor through it.
 */
import type { TypingSession } from "../editor/session.ts";
import type { AnswerEditor } from "../editor/answer-editor.ts";

export type DevHandle = {
  session: TypingSession | null;
  /** increments for every new session, so tests can wait for a fresh one */
  sessionCount: number;
  /** ms from navigation start until the latest editor was ready */
  readyMs: number | null;
  /** sounds played, "set/file" (the latest 50) */
  sounds: string[];
  /** React commits of the app (dev Profiler), to prove typing re-renders nothing */
  commits: number;
  /** preview a theme without saving it (null = back to the saved one) */
  previewTheme: ((name: string | null) => void) | null;
  /** question track: the code answer editor on screen */
  answerEditor?: AnswerEditor | null;
};

export const devHandle: DevHandle = {
  session: null,
  sessionCount: 0,
  readyMs: null,
  sounds: [],
  commits: 0,
  previewTheme: null,
};

if (import.meta.env.DEV && typeof window !== "undefined") {
  (window as unknown as { __mmt: DevHandle }).__mmt = devHandle;
}
