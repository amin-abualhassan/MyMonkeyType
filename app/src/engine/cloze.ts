/**
 * Fill-in-the-blank (docs/PLAN_PHASE2.md P2-3): which stretches of a target
 * become blanks. Pure and seeded, so an attempt can be reproduced.
 *
 * Candidates come from the strategies (token classification, P2-1.2) and the
 * authored blanks; they never split a token, always balance their brackets
 * and quotes, stay on one line, and never overlap. Touching blanks merge.
 * Blanks are picked in a seeded order until they hide the density's share of
 * the typed characters (within ±5%), authored blanks first.
 */
import { prng } from "./fade.ts";
import type { Gap } from "./locked.ts";
import { classifyTokens, structuralSpans, type ApiVocab } from "./tokens.ts";

export const CLOZE_STRATEGY_NAMES = [
  "api",
  "args",
  "conditions",
  "returns",
  "operators",
  "lines",
  "authored",
] as const;
export type ClozeStrategyName = (typeof CLOZE_STRATEGY_NAMES)[number];
export type Density = "low" | "medium" | "high";

/** Share of the typed (non-space) characters hidden at each density. */
export const DENSITY_SHARE: Record<Density, number> = {
  low: 0.1,
  medium: 0.2,
  high: 0.35,
};
/** how far the hidden share may land from the density's */
export const DENSITY_TOLERANCE = 0.05;

export type ClozeInput = {
  target: string;
  strategies: readonly ClozeStrategyName[];
  density: Density;
  seed: number;
  /** authored blanks (content files): substrings and line indexes */
  authored?: { blanks?: readonly string[]; blankLines?: readonly number[] };
  api?: ApiVocab;
};

export type Candidate = Gap & { strategy: ClozeStrategyName };

const ARITH = new Set([
  "+",
  "-",
  "*",
  "/",
  "//",
  "%",
  "**",
  "<<",
  ">>",
  "&",
  "|",
  "^",
  "~",
]);
const TRIVIAL_LINE =
  /^(?:pass|break|continue|return|else:|try:|finally:|[)\]}:,]+)$/;
const WORD = /[A-Za-z0-9_]/;

/** Brackets and quotes balanced (quote-aware). */
export function isBalanced(s: string): boolean {
  const stack: string[] = [];
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  let quote: string | null = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"') quote = c;
    else if (c === "(" || c === "[" || c === "{") stack.push(c);
    else if (c in pairs && stack.pop() !== pairs[c]) return false;
  }
  return stack.length === 0 && quote === null;
}

const nonSpace = (s: string) => s.replace(/\s/g, "").length;

/** The first line with code, as a blank without its indentation (balanced only). */
function firstLineBlank(target: string): Candidate | null {
  let at = 0;
  for (const line of target.split("\n")) {
    const code = line.trim();
    if (code !== "" && isBalanced(code)) {
      const start = at + line.length - line.trimStart().length;
      return { start, end: start + code.length, strategy: "lines" };
    }
    at += line.length + 1;
  }
  return null;
}

/** Every candidate blank for the chosen strategies. */
export function clozeCandidates(input: ClozeInput): Candidate[] {
  const { target } = input;
  const want = new Set(input.strategies);
  const tokens = classifyTokens(target, input.api ? { api: input.api } : {});
  const out: Candidate[] = [];
  const add = (start: number, end: number, strategy: ClozeStrategyName) => {
    while (end > start && /\s/.test(target[end - 1]!)) end--;
    if (end <= start) return;
    const text = target.slice(start, end);
    if (text.includes("\n") || !isBalanced(text)) return;
    out.push({ start, end, strategy });
  };
  if (want.has("api")) {
    for (const t of tokens) if (t.api) add(t.start, t.end, "api");
  }
  const spans = structuralSpans(target, tokens);
  if (want.has("args")) {
    for (const s of spans)
      if (s.kind === "key-argument" || s.kind === "lambda-body")
        add(s.start, s.end, "args");
    // the argument list of a call: what is between its brackets
    tokens.forEach((t, k) => {
      if (t.text !== "(" || k === 0) return;
      const callee = tokens[k - 1]!;
      if (
        !["builtin-call", "stdlib-call", "method-call", "identifier"].includes(
          callee.cls,
        ) ||
        callee.end !== t.start
      )
        return;
      let depth = 0;
      for (let j = k; j < tokens.length; j++) {
        const u = tokens[j]!;
        if (u.cls === "bracket") depth += "([{".includes(u.text) ? 1 : -1;
        if (depth === 0) {
          if (j > k + 1 && u.start - t.end <= 40) add(t.end, u.start, "args");
          break;
        }
      }
    });
  }
  for (const s of spans) {
    if (s.kind === "condition" && want.has("conditions"))
      add(s.start, s.end, "conditions");
    if (s.kind === "return-expr" && want.has("returns"))
      add(s.start, s.end, "returns");
  }
  if (want.has("operators")) {
    for (const t of tokens) {
      if (t.cls === "comparison" || (t.cls === "operator" && ARITH.has(t.text)))
        add(t.start, t.end, "operators");
    }
  }
  const lines = target.split("\n");
  const starts: number[] = [];
  let at = 0;
  for (const l of lines) {
    starts.push(at);
    at += l.length + 1;
  }
  const wholeLine = (i: number, strategy: ClozeStrategyName) => {
    const l = lines[i];
    if (l === undefined || l.trim() === "") return;
    add(starts[i]!, starts[i]! + l.length, strategy);
  };
  if (want.has("lines")) {
    lines.forEach((l, i) => {
      if (!TRIVIAL_LINE.test(l.trim()) && l.trim().length >= 4)
        wholeLine(i, "lines");
    });
  }
  if (want.has("authored")) {
    for (const i of input.authored?.blankLines ?? []) wholeLine(i, "authored");
    for (const b of input.authored?.blanks ?? []) {
      for (let i = target.indexOf(b); i >= 0; i = target.indexOf(b, i + 1)) {
        const end = i + b.length;
        if (WORD.test(b[0]!) && i > 0 && WORD.test(target[i - 1]!)) continue;
        if (WORD.test(b[b.length - 1]!) && WORD.test(target[end] ?? ""))
          continue;
        add(i, end, "authored");
      }
    }
  }
  return out;
}

const overlaps = (a: Gap, b: Gap) => a.start < b.end && b.start < a.end;

/** Merges touching blanks (balanced pieces side by side stay balanced). */
function mergeTouching(gaps: Gap[]): Gap[] {
  const sorted = [...gaps].sort((a, b) => a.start - b.start);
  const out: Gap[] = [];
  for (const g of sorted) {
    const last = out[out.length - 1];
    if (last && g.start <= last.end) last.end = Math.max(last.end, g.end);
    else out.push({ ...g });
  }
  return out;
}

export type ClozeBlanks = {
  /** blanks as target offsets, sorted, never touching */
  gaps: Gap[];
  /** share of the typed non-space characters they hide */
  share: number;
  /** which strategy each chosen candidate came from */
  strategies: ClozeStrategyName[];
};

/**
 * The blanks of one attempt: authored blanks first (when that strategy is
 * on), then the other candidates in a seeded order, each taken if it doesn't
 * overlap one already taken and keeps the hidden share within the density's
 * upper bound, until the share reaches the density. There is always at least
 * one blank when there is any candidate.
 */
export function clozeBlanks(input: ClozeInput): ClozeBlanks {
  const total = nonSpace(input.target);
  const goal = DENSITY_SHARE[input.density];
  const lower = goal - DENSITY_TOLERANCE;
  const upper = goal + DENSITY_TOLERANCE;
  const rand = prng(input.seed);
  const all = clozeCandidates(input);
  const authored = all.filter((c) => c.strategy === "authored");
  const rest = all.filter((c) => c.strategy !== "authored");
  const shareOf = (gaps: Gap[]) =>
    total === 0
      ? 0
      : mergeTouching(gaps).reduce(
          (n, g) => n + nonSpace(input.target.slice(g.start, g.end)),
          0,
        ) / total;
  const shuffle = <T>(xs: T[]): T[] => {
    const out = [...xs];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [out[i], out[j]] = [out[j]!, out[i]!];
    }
    return out;
  };
  /** One pass: authored first, then the others, while the share stays under the bound. */
  const pick = (order: Candidate[]) => {
    const chosen: Candidate[] = [];
    let hidden = 0;
    for (const c of order) {
      if (hidden >= goal) break;
      if (chosen.some((x) => overlaps(x, c))) continue;
      const next = shareOf([...chosen, c]);
      if (next > upper) continue;
      chosen.push(c);
      hidden = next;
    }
    // short of the band: fill with what still fits, smallest last
    if (hidden < lower) {
      const left = order
        .filter((c) => !chosen.some((x) => overlaps(x, c)))
        .sort((x, y) => y.end - y.start - (x.end - x.start));
      for (const c of left) {
        if (hidden >= goal) break;
        if (chosen.some((x) => overlaps(x, c))) continue;
        const next = shareOf([...chosen, c]);
        if (next > upper) continue;
        chosen.push(c);
        hidden = next;
      }
    }
    return { chosen, hidden };
  };
  // a few seeded orders; the first that lands in the band wins, else the closest
  let best: { chosen: Candidate[]; hidden: number } | null = null;
  for (let trial = 0; trial < 24; trial++) {
    const t = pick([...shuffle(authored), ...shuffle(rest)]);
    const dist = (h: number) => Math.abs(h - goal);
    if (!best || dist(t.hidden) < dist(best.hidden)) best = t;
    if (t.hidden >= lower && t.hidden <= upper) break;
  }
  let { chosen, hidden } = best ?? { chosen: [], hidden: 0 };
  if (chosen.length === 0 && all.length > 0) {
    // nothing fits the density: the smallest candidate, so there is a blank
    const smallest = [...all].sort(
      (a, b) => a.end - a.start - (b.end - b.start) || a.start - b.start,
    )[0]!;
    chosen = [smallest];
    hidden = shareOf(chosen);
  }
  if (chosen.length === 0) {
    // no candidate at all (a bare literal like `11`, a drill's answer): the
    // first line with code, without its indentation, so there is a blank
    const whole = firstLineBlank(input.target);
    if (whole) {
      chosen = [whole];
      hidden = shareOf(chosen);
    }
  }
  return {
    gaps: mergeTouching(chosen),
    share: hidden,
    strategies: chosen.map((c) => c.strategy),
  };
}
