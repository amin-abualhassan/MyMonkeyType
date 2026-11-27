/**
 * Per-snippet statistics from history (feeds the results screen, filters,
 * sorting, the library and the weakness score). Pure.
 */
import type { AttemptRecord } from "../data/schema.ts";
import { isSnippetAttempt, isWholeAttempt } from "./attempt-kinds.ts";
import {
  DEFAULT_MASTERY,
  masteredLevel,
  type MasteryLevel,
  type MasteryOptions,
} from "./mastery.ts";

export type Trend = "improving" | "flat" | "declining";

export type SnippetStats = {
  attempts: number;
  completed: number;
  bestAccuracy: number;
  lastAccuracy: number;
  avgAccuracy: number;
  /** average accuracy of the last 3 attempts */
  recentAccuracy: number;
  bestCpm: number;
  lastCpm: number;
  avgCpm: number;
  /** fastest completed attempt, ms (null if none completed) */
  bestTimeMs: number | null;
  lastPractisedAt: number;
  trend: Trend | null;
  /** errors per 100 effective characters, over all attempts */
  mistakeRate: number;
  /** hesitations per 100 effective characters */
  hesitationRate: number;
  /** hints per attempt */
  hintRate: number;
  mastered: MasteryLevel;
  /** the snippet's text changed since the last attempt */
  changedSinceLast: boolean;
};

export const TREND_WINDOW = 5;
/** relative CPM change per attempt that counts as a trend */
const TREND_THRESHOLD = 0.03;

const mean = (xs: readonly number[]) =>
  xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;

/** Slope of a least-squares line through the last attempts, relative to their mean. */
export function trendOf(values: readonly number[]): Trend | null {
  const ys = values.slice(-TREND_WINDOW);
  if (ys.length < 3) return null;
  const xm = (ys.length - 1) / 2;
  const ym = mean(ys);
  let num = 0;
  let den = 0;
  ys.forEach((y, x) => {
    num += (x - xm) * (y - ym);
    den += (x - xm) ** 2;
  });
  const rel = ym > 0 ? num / den / ym : 0;
  if (rel > TREND_THRESHOLD) return "improving";
  if (rel < -TREND_THRESHOLD) return "declining";
  return "flat";
}

export function groupBySnippet(
  attempts: readonly AttemptRecord[],
): Map<string, AttemptRecord[]> {
  const out = new Map<string, AttemptRecord[]>();
  for (const a of attempts) {
    // symbol drills type fragments, not the snippet (P2-4.2)
    if (!isSnippetAttempt(a)) continue;
    const list = out.get(a.snippetId);
    if (list) list.push(a);
    else out.set(a.snippetId, [a]);
  }
  for (const list of out.values())
    list.sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  return out;
}

/** @param attempts one snippet's attempts, oldest first (non-empty) */
export function snippetStats(
  attempts: readonly AttemptRecord[],
  currentHash: string,
  opts: MasteryOptions = DEFAULT_MASTERY,
): SnippetStats {
  const last = attempts[attempts.length - 1]!;
  const acc = attempts.map((a) => a.accuracy);
  const completed = attempts.filter((a) => a.completed);
  // speed only from finished attempts of the whole snippet: a submit
  // part-way, a chunk or a cloze attempt is not a speed (P2-2, P2-3)
  const whole = completed.filter(isWholeAttempt);
  const cpm = whole.map((a) => a.cpm);
  const chars = attempts.reduce((n, a) => n + a.effectiveChars, 0);
  const per100 = (count: number) => (chars > 0 ? (count / chars) * 100 : 0);
  return {
    attempts: attempts.length,
    completed: completed.length,
    bestAccuracy: Math.max(...acc),
    lastAccuracy: last.accuracy,
    avgAccuracy: mean(acc),
    recentAccuracy: mean(acc.slice(-3)),
    bestCpm: cpm.length ? Math.max(...cpm) : 0,
    lastCpm: cpm.length ? cpm[cpm.length - 1]! : 0,
    avgCpm: mean(cpm),
    bestTimeMs: whole.length ? Math.min(...whole.map((a) => a.activeMs)) : null,
    lastPractisedAt: Date.parse(last.finishedAt),
    trend: trendOf(whole.map((a) => a.cpm)),
    mistakeRate: per100(attempts.reduce((n, a) => n + a.errors.length, 0)),
    hesitationRate: per100(
      attempts.reduce((n, a) => n + a.hesitations.length, 0),
    ),
    hintRate:
      attempts.reduce((n, a) => n + a.hints.length, 0) / attempts.length,
    mastered: masteredLevel(attempts, opts),
    changedSinceLast: last.contentHash !== currentHash,
  };
}

/** Best and average of earlier attempts, for "vs best / vs average" on the results screen. */
export function comparison(previous: readonly AttemptRecord[]) {
  if (previous.length === 0) return null;
  const cpm = previous
    .filter((a) => a.completed && isWholeAttempt(a))
    .map((a) => a.cpm);
  return {
    bestCpm: cpm.length ? Math.max(...cpm) : 0,
    avgCpm: mean(cpm),
    bestAccuracy: Math.max(...previous.map((a) => a.accuracy)),
    avgAccuracy: mean(previous.map((a) => a.accuracy)),
  };
}
