/** A finished typing session → the record stored in history.jsonl. */
import type { AttemptResult } from "../editor/session.ts";
import { ATTEMPT_VERSION, type AttemptRecord } from "../data/schema.ts";

export function attemptRecord(
  r: AttemptResult,
  extra: { id?: string; sessionId?: string | null } = {},
): AttemptRecord {
  const m = r.metrics;
  return {
    v: ATTEMPT_VERSION,
    id: extra.id ?? crypto.randomUUID(),
    snippetId: r.snippetId,
    contentHash: r.contentHash,
    sessionId: extra.sessionId ?? null,
    startedAt: new Date(r.startedAt).toISOString(),
    finishedAt: new Date(r.finishedAt).toISOString(),
    completed: r.completed,
    submittedWithMistakes: r.submittedWithMistakes,
    mistakesLeft: r.mistakesLeft,
    fadeLevel: r.fadeLevel,
    fadeSeed: r.fadeSeed,
    mistakeMode: r.mistakeMode,
    editorPresetId: r.editorPresetId,
    usedPrefill: r.usedPrefill,
    activeMs: Math.round(m.activeMs),
    effectiveChars: m.effectiveChars,
    cpm: m.cpm,
    wpm: m.wpm,
    keystrokes: m.keystrokes,
    contentKeystrokes: m.contentKeystrokes,
    correctKeystrokes: m.correctKeystrokes,
    accuracy: m.accuracy,
    backspaces: m.backspaces,
    pasteAttempts: m.pasteAttempts,
    errors: m.errors.map((e) => ({ ...e, at: Math.round(e.at) })),
    hesitations: m.hesitations.map((h) => ({ ...h, ms: Math.round(h.ms) })),
    hints: m.hints,
    timePerLine: m.timePerLine.map((t) => Math.round(t)),
  };
}

/** The number formats the results screen shows (and the tests compare). */
export const fmt = {
  time: (ms: number) => `${(ms / 1000).toFixed(1)}s`,
  cpm: (cpm: number) => String(Math.round(cpm)),
  wpm: (wpm: number) => String(Math.round(wpm)),
  // floored, like Monkeytype: any mistake shows below 100%
  pct: (x: number) => `${Math.floor(x * 100 + 1e-9)}%`,
  signed: (x: number) => (x > 0 ? `+${Math.round(x)}` : String(Math.round(x))),
};
