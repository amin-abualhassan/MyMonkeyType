/**
 * The stats page's numbers (§7.3), computed from history in memory. Pure.
 * Days are local calendar days ("YYYY-MM-DD").
 */
import type { AttemptRecord } from "../data/schema.ts";
import type { MasteryLevel } from "./mastery.ts";

const DAY = 24 * 60 * 60 * 1000;

/** Local calendar day of a timestamp. */
export function localDay(t: number | string): string {
  const d = new Date(t);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${dd}`;
}

export type Totals = {
  attempts: number;
  completed: number;
  /** active typing time, ms */
  activeMs: number;
  /** characters typed (effective, without leading indentation) */
  chars: number;
  /** distinct snippets practised */
  snippets: number;
  /** distinct days with an attempt */
  days: number;
  /** consecutive days up to today (or yesterday) with an attempt */
  streak: number;
};

export function totals(
  attempts: readonly AttemptRecord[],
  now: number,
): Totals {
  const days = new Set(attempts.map((a) => localDay(a.finishedAt)));
  return {
    attempts: attempts.length,
    completed: attempts.filter((a) => a.completed).length,
    activeMs: attempts.reduce((n, a) => n + a.activeMs, 0),
    chars: attempts.reduce((n, a) => n + a.effectiveChars, 0),
    snippets: new Set(attempts.map((a) => a.snippetId)).size,
    days: days.size,
    streak: streak(days, now),
  };
}

/** Days in a row with practice, ending today (or yesterday: today isn't over). */
export function streak(days: ReadonlySet<string>, now: number): number {
  let t = now;
  if (!days.has(localDay(t))) t -= DAY;
  let n = 0;
  while (days.has(localDay(t))) {
    n++;
    t -= DAY;
  }
  return n;
}

export type DayPoint = {
  day: string;
  attempts: number;
  /** averages over the day's completed attempts (null if none completed) */
  cpm: number | null;
  accuracy: number | null;
  activeMs: number;
};

/** One point per day with practice, oldest first. */
export function dailySeries(attempts: readonly AttemptRecord[]): DayPoint[] {
  const byDay = new Map<string, AttemptRecord[]>();
  for (const a of attempts) {
    const d = localDay(a.finishedAt);
    const list = byDay.get(d);
    if (list) list.push(a);
    else byDay.set(d, [a]);
  }
  const mean = (xs: number[]) =>
    xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null;
  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, list]) => {
      const done = list.filter((a) => a.completed);
      return {
        day,
        attempts: list.length,
        cpm: mean(done.map((a) => a.cpm)),
        accuracy: mean(done.map((a) => a.accuracy)),
        activeMs: list.reduce((n, a) => n + a.activeMs, 0),
      };
    });
}

export const MASTERY_BUCKETS = ["none", "0", "1", "2", "3"] as const;
export type MasteryBucket = (typeof MASTERY_BUCKETS)[number];

export type KindMastery = {
  kind: string;
  total: number;
  counts: Record<MasteryBucket, number>;
};

/** How many snippets of each kind have mastered each fade level. */
export function masteryByKind(
  snippets: readonly { id: string; kind: string }[],
  mastered: (id: string) => MasteryLevel | null,
  kinds: readonly string[],
): KindMastery[] {
  return kinds
    .map((kind) => {
      const counts: Record<MasteryBucket, number> = {
        none: 0,
        "0": 0,
        "1": 0,
        "2": 0,
        "3": 0,
      };
      const mine = snippets.filter((s) => s.kind === kind);
      for (const s of mine) {
        const m = mastered(s.id);
        counts[m === null || m < 0 ? "none" : (String(m) as MasteryBucket)]++;
      }
      return { kind, total: mine.length, counts };
    })
    .filter((k) => k.total > 0);
}

/** How a character is shown in the missed-characters list. */
export function charLabel(c: string): string {
  if (c === "\n") return "⏎";
  if (c === " ") return "␠";
  if (c === "\t") return "⇥";
  return c;
}

export type MissedChar = { char: string; count: number; share: number };

/** The characters you were supposed to type when you made mistakes, most first. */
export function missedChars(
  attempts: readonly AttemptRecord[],
  limit = 20,
): MissedChar[] {
  const counts = new Map<string, number>();
  let total = 0;
  for (const a of attempts) {
    for (const e of a.errors) {
      const c = e.expected === "" ? "\n" : e.expected[0]!;
      counts.set(c, (counts.get(c) ?? 0) + 1);
      total++;
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([char, count]) => ({ char, count, share: count / total }));
}

export type CalendarDay = { day: string; count: number; future: boolean };

/**
 * Practice-days calendar: `weeks` columns of 7 days (Monday first), the last
 * column holding today.
 */
export function calendar(
  attempts: readonly AttemptRecord[],
  now: number,
  weeks = 26,
): CalendarDay[][] {
  const counts = new Map<string, number>();
  for (const a of attempts) {
    const d = localDay(a.finishedAt);
    counts.set(d, (counts.get(d) ?? 0) + 1);
  }
  const today = new Date(now);
  const mondayOffset = (today.getDay() + 6) % 7;
  const start = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - mondayOffset - (weeks - 1) * 7,
  );
  const todayKey = localDay(now);
  const out: CalendarDay[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col: CalendarDay[] = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate() + w * 7 + d,
      );
      const day = localDay(date.getTime());
      col.push({
        day,
        count: counts.get(day) ?? 0,
        future: day > todayKey,
      });
    }
    out.push(col);
  }
  return out;
}

/** The latest attempts, newest first. */
export function recentAttempts(
  attempts: readonly AttemptRecord[],
  n = 20,
): AttemptRecord[] {
  return [...attempts]
    .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))
    .slice(0, n);
}
