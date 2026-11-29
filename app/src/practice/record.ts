/** A finished typing session → the record stored in history.jsonl. */
import type { AttemptResult } from "../editor/session.ts";
import { ATTEMPT_VERSION, type AttemptRecord } from "../data/schema.ts";

/** Phase 2 fields the practice page knows about an attempt (all optional). */
export type AttemptExtras = Partial<
  Pick<
    AttemptRecord,
    | "mode"
    | "chunk"
    | "cloze"
    | "sprintId"
    | "drill"
    | "recipeRunId"
    | "blockIndex"
    | "firstKeyMs"
    | "awayMs"
  >
>;

/** D2.5: what a recall-first unit records about its timing (nothing for other units). */
export function recallTiming(
  r: Pick<AttemptResult, "firstKeyMs" | "awayMs">,
  recall: boolean | undefined,
): Pick<AttemptExtras, "firstKeyMs" | "awayMs"> {
  if (!recall) return {};
  return {
    ...(r.firstKeyMs !== null ? { firstKeyMs: r.firstKeyMs } : {}),
    ...(r.awayMs > 0 ? { awayMs: r.awayMs } : {}),
  };
}

export function attemptRecord(
  r: AttemptResult,
  extra: { id?: string; sessionId?: string | null } & AttemptExtras = {},
): AttemptRecord {
  const m = r.metrics;
  const { id: _id, sessionId: _sid, ...phase2 } = extra;
  // Phase 1 records stay byte-for-byte the same shape: Phase 2 fields only when used
  const style =
    r.fadeStyle && r.fadeStyle !== "lines"
      ? {
          fadeStyle: r.fadeStyle,
          hiddenShare: Math.round(r.hiddenShare * 1000) / 1000,
        }
      : {};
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
    ...style,
    // Phase 2.5: only when it happened (an ordinary attempt keeps its shape)
    ...(r.revealed ? { revealed: true as const } : {}),
    ...(r.alt > 0 ? { alt: r.alt } : {}),
    ...Object.fromEntries(
      Object.entries(phase2).filter(([, v]) => v !== undefined),
    ),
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
