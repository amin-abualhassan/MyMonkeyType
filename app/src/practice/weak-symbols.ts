/**
 * Weak symbols (docs/PLAN_PHASE2.md P2-4.2). Pure, derived from history.
 *
 * For each expected character (and each bigram: the character before it on
 * the line plus the expected one): error rate = errors ÷ occurrences typed,
 * smoothed towards the overall error rate (a Bayesian average, so a rare
 * character with one slip doesn't top the list), recent attempts weighing
 * more (exponential decay, half-life 14 days by default).
 */
import type { AttemptRecord } from "../data/schema.ts";
import { indentOf, normalize } from "../engine/text.ts";
import { modeOf } from "./attempt-kinds.ts";

const DAY = 86_400_000;
/** below this many characters typed, drills use a general symbol set */
export const MIN_TYPED_FOR_ANALYSIS = 500;

export type WeakSymbol = {
  /** one character, or two for a bigram */
  symbol: string;
  occurrences: number;
  errors: number;
  /** smoothed error rate */
  rate: number;
  /** "worse" / "better" over the last two weeks vs the two before */
  trend: "worse" | "better" | "flat" | null;
  /** weekly smoothed rates, oldest first (8 weeks) */
  series: number[];
  /** snippets where it was missed most */
  snippets: string[];
};

export type WeakSymbols = {
  chars: WeakSymbol[];
  bigrams: WeakSymbol[];
  /** characters typed in all (not weighted), for the drill fallback */
  typedChars: number;
  /** overall error rate (weighted) */
  overall: number;
};

export type Sources = (
  snippetId: string,
) => { target: string; prefill: string } | undefined;

type Typed = Pick<
  AttemptRecord,
  "snippetId" | "errors" | "usedPrefill" | "finishedAt"
> &
  Partial<Pick<AttemptRecord, "mode" | "chunk" | "cloze" | "drill">>;

/** The text lines an attempt typed, and which lines/columns counted. */
function typedText(a: Typed, sources: Sources): string[] | null {
  if (modeOf(a) === "symbol-drill")
    return a.drill ? a.drill.text.split("\n") : null;
  // a solution from blank (S5) types nothing to count
  if (modeOf(a) === "solve") return null;
  const src = sources(a.snippetId);
  if (!src) return null;
  const full =
    a.usedPrefill || !src.prefill
      ? src.target
      : normalize(`${src.prefill}\n${src.target}`);
  return full.split("\n");
}

/** Characters (and bigrams) an attempt typed, as counts. */
function occurrencesOf(a: Typed, lines: string[]): Map<string, number> {
  const out = new Map<string, number>();
  const bump = (k: string) => out.set(k, (out.get(k) ?? 0) + 1);
  const count = (line: string, from: number, to: number) => {
    for (let c = Math.max(from, indentOf(line)); c < to; c++) {
      const ch = line[c]!;
      if (ch === " ") continue;
      bump(ch);
      if (c > indentOf(line)) bump(line[c - 1]! + ch);
    }
  };
  if (a.cloze) {
    for (const b of a.cloze.blanks) {
      const line = lines[b.line] ?? "";
      count(line, b.col, b.col + b.answer.length);
    }
  } else if (a.chunk) {
    for (let i = a.chunk.startLine; i <= a.chunk.endLine; i++)
      count(lines[i] ?? "", 0, (lines[i] ?? "").length);
  } else {
    for (const l of lines) count(l, 0, l.length);
  }
  return out;
}

type Acc = {
  occ: Map<string, number>;
  err: Map<string, number>;
  where: Map<string, Map<string, number>>;
};
const emptyAcc = (): Acc => ({
  occ: new Map(),
  err: new Map(),
  where: new Map(),
});
const add = (m: Map<string, number>, k: string, v: number) =>
  m.set(k, (m.get(k) ?? 0) + v);

function accumulate(
  attempts: readonly Typed[],
  sources: Sources,
  weight: (a: Typed) => number,
): { acc: Acc; typed: number } {
  const acc = emptyAcc();
  let typed = 0;
  for (const a of attempts) {
    const lines = typedText(a, sources);
    if (!lines) continue;
    const w = weight(a);
    for (const [k, n] of occurrencesOf(a, lines)) {
      add(acc.occ, k, w * n);
      if (k.length === 1) typed += n;
    }
    for (const e of a.errors) {
      if (!e.expected || e.expected === "⏎" || e.expected === " ") continue;
      add(acc.err, e.expected, w);
      const line = lines[e.line] ?? "";
      const prev = e.col > indentOf(line) ? line[e.col - 1] : undefined;
      if (prev !== undefined) add(acc.err, prev + e.expected, w);
      for (const k of prev !== undefined
        ? [e.expected, prev + e.expected]
        : [e.expected]) {
        const where = acc.where.get(k) ?? new Map<string, number>();
        add(where, a.snippetId, 1);
        acc.where.set(k, where);
      }
    }
  }
  return { acc, typed };
}

export type WeakOptions = {
  now: number;
  halfLifeDays?: number;
  /** prior strength of the Bayesian average, in occurrences */
  prior?: number;
};

export function weakSymbols(
  attempts: readonly Typed[],
  sources: Sources,
  opts: WeakOptions,
): WeakSymbols {
  const half = opts.halfLifeDays ?? 14;
  const m = opts.prior ?? 20;
  const age = (a: Typed) =>
    Math.max(0, opts.now - Date.parse(a.finishedAt)) / DAY;
  const { acc, typed } = accumulate(attempts, sources, (a) =>
    Math.pow(0.5, age(a) / half),
  );
  let occAll = 0;
  let errAll = 0;
  for (const [k, v] of acc.occ) if (k.length === 1) occAll += v;
  for (const [k, v] of acc.err) if (k.length === 1) errAll += v;
  const p0 = occAll > 0 ? errAll / occAll : 0;
  const smooth = (e: number, o: number) => (e + m * p0) / (o + m);

  // trend: the last two weeks against the two before (unweighted windows)
  const window = (from: number, to: number) =>
    accumulate(
      attempts.filter((a) => age(a) >= from && age(a) < to),
      sources,
      () => 1,
    ).acc;
  const recent = window(0, 14);
  const before = window(14, 28);
  const weeks = Array.from({ length: 8 }, (_, i) =>
    window(7 * (7 - i), 7 * (8 - i)),
  );

  const list = (bigrams: boolean): WeakSymbol[] =>
    [...acc.occ.entries()]
      .filter(([k]) => (k.length === 2) === bigrams)
      .map(([k, occ]) => {
        const err = acc.err.get(k) ?? 0;
        const r1 = recent.occ.get(k)
          ? smooth(recent.err.get(k) ?? 0, recent.occ.get(k)!)
          : null;
        const r0 = before.occ.get(k)
          ? smooth(before.err.get(k) ?? 0, before.occ.get(k)!)
          : null;
        const trend: WeakSymbol["trend"] =
          r1 === null || r0 === null
            ? null
            : r1 > r0 * 1.15
              ? "worse"
              : r1 < r0 * 0.85
                ? "better"
                : "flat";
        const where = [...(acc.where.get(k)?.entries() ?? [])]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([id]) => id);
        return {
          symbol: k,
          occurrences: occ,
          errors: err,
          rate: smooth(err, occ),
          trend,
          series: weeks.map((w) =>
            w.occ.get(k) ? smooth(w.err.get(k) ?? 0, w.occ.get(k)!) : p0,
          ),
          snippets: where,
        };
      })
      .sort((a, b) => b.rate - a.rate || b.occurrences - a.occurrences);

  return {
    chars: list(false),
    bigrams: list(true),
    typedChars: typed,
    overall: p0,
  };
}
