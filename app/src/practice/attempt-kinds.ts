/**
 * Which attempts count for what (docs/PLAN_PHASE2.md). Phase 1 attempts
 * carry none of the Phase 2 fields and count everywhere, as before.
 *
 * - mastery and auto fade: whole-snippet attempts on the lines ladder
 *   (normal or sprint; never chunks, cloze, other fade styles, drills);
 * - speed and time stats: whole-snippet attempts (normal or sprint);
 * - a snippet's history: everything except symbol drills (they are fragments).
 */
import type { AttemptRecord, PracticeMode } from "../data/schema.ts";

type Kinded = Partial<Pick<AttemptRecord, "mode" | "chunk" | "fadeStyle">>;

export function modeOf(a: Kinded): PracticeMode {
  return a.mode ?? "normal";
}

/** The whole snippet was typed as itself (not a chunk, blanks or a fragment). */
export function isWholeAttempt(a: Kinded): boolean {
  const m = modeOf(a);
  return (m === "normal" || m === "sprint") && !a.chunk;
}

/** Counts for Phase 1's mastery and auto fade (the lines ladder only). */
export function countsForMastery(a: Kinded): boolean {
  return isWholeAttempt(a) && (a.fadeStyle ?? "lines") === "lines";
}

/**
 * Belongs to a snippet's own history and stats. A solution written from
 * blank (question track S5) counts on the snippet's card only: it types
 * nothing the typing stats could read.
 */
export function isSnippetAttempt(a: Kinded): boolean {
  const m = modeOf(a);
  return m !== "symbol-drill" && m !== "solve";
}
