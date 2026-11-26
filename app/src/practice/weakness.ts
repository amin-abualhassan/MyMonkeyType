/**
 * Weakness score (§5.3), 0 (strong) to 1 (weak), for "weakest first" sorting
 * and quick picks. Pure and transparent: a weighted sum of four parts.
 */
import type { SnippetStats } from "./stats.ts";

export const WEAKNESS_WEIGHTS = {
  /** how far from full mastery (fade 3) */
  mastery: 0.35,
  /** low accuracy in the last 3 attempts (80% or less counts as fully weak) */
  accuracy: 0.3,
  /** hesitations per 100 characters (5 or more counts as fully weak) */
  hesitation: 0.15,
  /** days since last practised (30 or more counts as fully stale) */
  staleness: 0.2,
} as const;

/** Score for a snippet never practised: weak, but below a snippet you keep failing. */
export const NEVER_PRACTISED_WEAKNESS = 0.6;

const DAY_MS = 24 * 60 * 60 * 1000;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export type WeaknessParts = Record<keyof typeof WEAKNESS_WEIGHTS, number>;

export function weaknessParts(stats: SnippetStats, now: number): WeaknessParts {
  return {
    mastery: 1 - (stats.mastered + 1) / 4,
    accuracy: clamp01((1 - stats.recentAccuracy) / 0.2),
    hesitation: clamp01(stats.hesitationRate / 5),
    staleness: clamp01((now - stats.lastPractisedAt) / DAY_MS / 30),
  };
}

export function weaknessScore(stats: SnippetStats | null, now: number): number {
  if (!stats) return NEVER_PRACTISED_WEAKNESS;
  const parts = weaknessParts(stats, now);
  return (
    Object.keys(WEAKNESS_WEIGHTS) as (keyof typeof WEAKNESS_WEIGHTS)[]
  ).reduce((sum, k) => sum + WEAKNESS_WEIGHTS[k] * parts[k], 0);
}
