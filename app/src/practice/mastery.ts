/**
 * Mastery and auto fade (§5.3). Pure.
 *
 * Fade level L is mastered when the last `window` attempts at level L or
 * higher were all completed with accuracy >= `minAccuracy` and no hints.
 */
import type { FadeLevel } from "../engine/fade.ts";
import type { AttemptRecord } from "../data/schema.ts";

export type MasteryOptions = { minAccuracy: number; window: number };
export const DEFAULT_MASTERY: MasteryOptions = { minAccuracy: 0.95, window: 2 };

/** -1 = nothing mastered yet. */
export type MasteryLevel = -1 | 0 | 1 | 2 | 3;

type MasteryInput = Pick<
  AttemptRecord,
  "fadeLevel" | "accuracy" | "hints" | "completed"
>;

export function qualifiesForMastery(
  a: MasteryInput,
  opts: MasteryOptions = DEFAULT_MASTERY,
): boolean {
  return a.completed && a.accuracy >= opts.minAccuracy && a.hints.length === 0;
}

/** @param attempts one snippet's attempts, oldest first */
export function masteredLevel(
  attempts: readonly MasteryInput[],
  opts: MasteryOptions = DEFAULT_MASTERY,
): MasteryLevel {
  for (let level = 3; level >= 0; level--) {
    const recent = attempts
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
