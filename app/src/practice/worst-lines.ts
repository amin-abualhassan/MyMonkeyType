/**
 * Worst lines (docs/PLAN_PHASE2.md P2-2). Pure.
 *
 * Each target line gets a score from history: errors, hesitations, hints and
 * time per character relative to the attempt's median line, recent attempts
 * weighing more. The chunk is the 3–12 line window that rises most above the
 * snippet's average, widened to whole statements (and a block header's body),
 * so the chunk is always something you can type on its own.
 */
import type { AttemptRecord } from "../data/schema.ts";
import { indentOf, isBlank } from "../engine/text.ts";
import { modeOf } from "./attempt-kinds.ts";

export const CHUNK_MIN = 3;
export const CHUNK_MAX = 12;
/** a line scoring at least this is "struggling" (the chunks filter) */
export const STRUGGLE_THRESHOLD = 1;
const DAY = 86_400_000;

export type LineScoreOptions = {
  now: number;
  /** recent attempts weigh more: weight halves every this many days */
  halfLifeDays?: number;
};

type Scored = Pick<
  AttemptRecord,
  | "errors"
  | "hesitations"
  | "hints"
  | "timePerLine"
  | "usedPrefill"
  | "contentHash"
  | "finishedAt"
> &
  Partial<Pick<AttemptRecord, "mode" | "chunk" | "alt">>;

const median = (xs: number[]) => {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

/** One attempt's raw score per target line. */
export function attemptLineScores(
  target: string,
  prefill: string,
  a: Scored,
): number[] {
  const lines = target.split("\n");
  // with the prefill off, the signature lines were typed first
  const shift =
    !a.usedPrefill && prefill !== "" ? prefill.split("\n").length : 0;
  const out = lines.map(() => 0);
  const add = (line: number, v: number) => {
    const i = line - shift;
    if (i >= 0 && i < out.length) out[i]! += v;
  };
  for (const e of a.errors) add(e.line, 2);
  for (const h of a.hesitations) add(h.line, 1);
  for (const h of a.hints) add(h.line, 1.5);
  // slowness: time per character against this attempt's median line
  const tpc: { i: number; v: number }[] = [];
  lines.forEach((l, i) => {
    const t = a.timePerLine[i + shift] ?? 0;
    const chars = l.length - indentOf(l) + 1;
    if (t > 0 && !isBlank(l)) tpc.push({ i, v: t / chars });
  });
  const mid = median(tpc.map((x) => x.v));
  if (mid > 0) {
    for (const { i, v } of tpc)
      out[i]! += Math.min(3, Math.max(0, v / mid - 1));
  }
  return out;
}

/**
 * Per target line: how much it struggled, weighted towards recent attempts
 * (current text only). An attempt typed as an accepted alternative is left
 * out: its lines are the alternative's, not the target's (review finding).
 */
export function lineScores(
  snippet: { target: string; prefill: string; hash: string },
  attempts: readonly Scored[],
  opts: LineScoreOptions,
): number[] {
  const half = opts.halfLifeDays ?? 7;
  const lines = snippet.target.split("\n");
  const total = lines.map(() => 0);
  let weights = 0;
  for (const a of attempts) {
    if (
      a.contentHash !== snippet.hash ||
      modeOf(a) === "symbol-drill" ||
      modeOf(a) === "solve" ||
      (a.alt ?? 0) > 0
    )
      continue;
    const age = Math.max(0, opts.now - Date.parse(a.finishedAt)) / DAY;
    const w = Math.pow(0.5, age / half);
    attemptLineScores(snippet.target, snippet.prefill, a).forEach((v, i) => {
      total[i]! += w * v;
    });
    weights += w;
  }
  return weights > 0 ? total.map((v) => v / weights) : total;
}

/** Bracket depth at the start of each line (strings and comments skipped). */
function depthAtLineStarts(lines: readonly string[]): number[] {
  const out: number[] = [];
  let depth = 0;
  for (const line of lines) {
    out.push(depth);
    let quote: string | null = null;
    for (let i = 0; i < line.length; i++) {
      const c = line[i]!;
      if (quote) {
        if (c === "\\") i++;
        else if (c === quote) quote = null;
      } else if (c === "#") break;
      else if (c === "'" || c === '"') quote = c;
      else if ("([{".includes(c)) depth++;
      else if (")]}".includes(c)) depth = Math.max(0, depth - 1);
    }
  }
  out.push(depth);
  return out;
}

const isHeader = (line: string) =>
  /:\s*$/.test(line.replace(/\s+#.*$/, "")) &&
  /^\s*(?:async\s+)?(?:def|class|for|while|if|elif|else|try|except|finally|with)\b/.test(
    line,
  );

/**
 * Widens [first, last] to whole statements: never starting inside a
 * bracketed continuation (a header wrapped over lines), never ending inside
 * one, and taking a trailing block header's body along. Blank edges dropped.
 */
export function expandToBlocks(
  target: string,
  first: number,
  last: number,
): { first: number; last: number } {
  const lines = target.split("\n");
  const depth = depthAtLineStarts(lines);
  let a = Math.max(0, Math.min(first, lines.length - 1));
  let b = Math.max(a, Math.min(last, lines.length - 1));
  while (a > 0 && depth[a]! > 0) a--;
  while (b < lines.length - 1 && depth[b + 1]! > 0) b++;
  if (isHeader(lines[b]!)) {
    const ind = indentOf(lines[b]!);
    while (
      b + 1 < lines.length &&
      (isBlank(lines[b + 1]!) || indentOf(lines[b + 1]!) > ind)
    )
      b++;
  }
  while (a < b && isBlank(lines[a]!)) a++;
  while (b > a && isBlank(lines[b]!)) b--;
  return { first: a, last: b };
}

/**
 * The worst window: 3–12 lines whose scores rise most above the snippet's
 * average (a plain "highest total" would always pick the longest window),
 * widened to whole statements. Null when nothing struggled.
 */
export function worstWindow(
  target: string,
  scores: readonly number[],
  opts: { min?: number; max?: number } = {},
): { first: number; last: number } | null {
  const lines = target.split("\n");
  const n = lines.length;
  if (scores.every((s) => s <= 0)) return null;
  const min = Math.min(opts.min ?? CHUNK_MIN, n);
  const max = Math.min(opts.max ?? CHUNK_MAX, n);
  const typed = lines.map((l) => !isBlank(l));
  const counted = scores.filter((_, i) => typed[i]);
  const mean = counted.reduce((s, x) => s + x, 0) / Math.max(1, counted.length);
  const adj = scores.map((s, i) => (typed[i] ? s - mean : -mean));
  let best = { first: 0, last: min - 1, v: -Infinity };
  for (let a = 0; a + min <= n; a++) {
    let sum = 0;
    for (let b = a; b < Math.min(n, a + max); b++) {
      sum += adj[b] ?? 0;
      if (b - a + 1 >= min && sum > best.v)
        best = { first: a, last: b, v: sum };
    }
  }
  return expandToBlocks(target, best.first, best.last);
}

/** The middle lines, for a snippet with no history at all. */
export function middleWindow(target: string): { first: number; last: number } {
  const n = target.split("\n").length;
  const len = Math.min(n, Math.max(CHUNK_MIN, Math.round(n / 3)));
  const first = Math.max(0, Math.floor((n - len) / 2));
  return expandToBlocks(target, first, first + len - 1);
}

/**
 * The chunk to practise: from history; with no history, from the latest
 * attempt (e.g. the one on the results screen); with nothing, the middle.
 */
export function worstLines(
  snippet: { target: string; prefill: string; hash: string },
  attempts: readonly Scored[],
  opts: LineScoreOptions & { latest?: Scored | null },
): { first: number; last: number } {
  const mine = attempts.filter((a) => a.contentHash === snippet.hash);
  const source = mine.length > 0 ? mine : opts.latest ? [opts.latest] : [];
  const scores = lineScores(snippet, source, opts);
  return worstWindow(snippet.target, scores) ?? middleWindow(snippet.target);
}

/** The chunks filter: any line scoring at least the threshold. */
export function hasStrugglingLines(
  scores: readonly number[],
  threshold = STRUGGLE_THRESHOLD,
): boolean {
  return scores.some((s) => s >= threshold);
}
