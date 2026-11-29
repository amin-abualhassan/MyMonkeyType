/**
 * Mastery and auto fade (§5.3). Pure.
 *
 * Fade level L is mastered when the last `window` attempts at level L or
 * higher were all completed with accuracy >= `minAccuracy` and no hints.
 */
import type { FadeLevel } from "../engine/fade.ts";
import type { AttemptRecord } from "../data/schema.ts";
import { countsForMastery } from "./attempt-kinds.ts";

export type MasteryOptions = { minAccuracy: number; window: number };
export const DEFAULT_MASTERY: MasteryOptions = { minAccuracy: 0.95, window: 2 };

/** -1 = nothing mastered yet. */
export type MasteryLevel = -1 | 0 | 1 | 2 | 3;

type MasteryInput = Pick<
  AttemptRecord,
  "fadeLevel" | "accuracy" | "hints" | "completed"
> &
  Partial<Pick<AttemptRecord, "mode" | "chunk" | "fadeStyle" | "revealed">>;

export function qualifiesForMastery(
  a: MasteryInput,
  opts: MasteryOptions = DEFAULT_MASTERY,
): boolean {
  return (
    a.completed &&
    a.accuracy >= opts.minAccuracy &&
    a.hints.length === 0 &&
    // D2.5: an attempt whose answer was revealed never masters a level
    !a.revealed
  );
}

/**
 * @param attempts one snippet's attempts, oldest first. Only whole-snippet
 *   attempts on the lines ladder count (P2-1.3, P2-2; attempt-kinds.ts).
 */
export function masteredLevel(
  attempts: readonly MasteryInput[],
  opts: MasteryOptions = DEFAULT_MASTERY,
): MasteryLevel {
  const ladder = attempts.filter(countsForMastery);
  for (let level = 3; level >= 0; level--) {
    const recent = ladder
      .filter((a) => a.fadeLevel >= level)
      .slice(-opts.window);
    if (
      recent.length === opts.window &&
      recent.every((a) => qualifiesForMastery(a, opts))
    ) {
      return level as MasteryLevel;
    }
  }
  return -1;
}

/** Auto fade: the highest mastered level plus one (capped at 3). */
export function autoFadeLevel(mastered: MasteryLevel): FadeLevel {
  return Math.min(3, mastered + 1) as FadeLevel;
}
