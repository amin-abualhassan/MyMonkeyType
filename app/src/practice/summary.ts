/** End-of-session summary (§5.2): totals, the weakest snippet, mastery changes. Pure. */
import type { AttemptRecord } from "../data/schema.ts";
import type { MasteryLevel } from "./mastery.ts";

export type MasteryChange = {
  snippetId: string;
  from: MasteryLevel;
  to: MasteryLevel;
};

export type SessionSummary = {
  attempts: number;
  completed: number;
  activeMs: number;
  avgCpm: number;
  avgAccuracy: number;
  errors: number;
  hints: number;
  weakest: { snippetId: string; accuracy: number; cpm: number } | null;
  masteryChanges: MasteryChange[];
};

export function summarizeSession(
  attempts: readonly AttemptRecord[],
  masteryBefore: ReadonlyMap<string, MasteryLevel>,
  masteryAfter: ReadonlyMap<string, MasteryLevel>,
): SessionSummary {
  const n = attempts.length;
  const weakest = [...attempts].sort(
    (a, b) => a.accuracy - b.accuracy || a.cpm - b.cpm,
  )[0];
  const ids = [...new Set(attempts.map((a) => a.snippetId))];
  return {
    attempts: n,
    completed: attempts.filter((a) => a.completed).length,
    activeMs: attempts.reduce((t, a) => t + a.activeMs, 0),
    avgCpm: n ? attempts.reduce((t, a) => t + a.cpm, 0) / n : 0,
    avgAccuracy: n ? attempts.reduce((t, a) => t + a.accuracy, 0) / n : 0,
    errors: attempts.reduce((t, a) => t + a.errors.length, 0),
    hints: attempts.reduce((t, a) => t + a.hints.length, 0),
    weakest: weakest
      ? {
          snippetId: weakest.snippetId,
          accuracy: weakest.accuracy,
          cpm: weakest.cpm,
        }
      : null,
    masteryChanges: ids
      .map((id) => ({
        snippetId: id,
        from: masteryBefore.get(id) ?? -1,
        to: masteryAfter.get(id) ?? -1,
      }))
      .filter((c) => c.from !== c.to),
  };
}
