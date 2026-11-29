/**
 * Accepted alternatives (Phase 2.5, D2.4), as pure functions.
 *
 * Recall drills often have more than one right form. A unit can list up to 4
 * alternative answers; while you type, every alternative still possible for
 * the document is tracked: a keystroke is right if any of them accepts it,
 * the ghost and hints follow the first possible one, and the attempt is
 * complete as soon as any one is.
 *
 * "Accept either quote style" works the same way without listing anything:
 * a string literal whose text holds no quote of either kind may be typed
 * with `'` or `"`. The document decides: where it has the other quote at a
 * literal's opening delimiter, the target takes that quote at both ends
 * (same length, so every offset stays put).
 */
import {
  DEFAULT_PROFILE,
  evaluate,
  type Cursor,
  type EngineProfile,
  type Evaluation,
} from "./evaluate.ts";
import type { LockedLayout } from "./locked.ts";
import { indentOf, isBlank, offsetToPos } from "./text.ts";
import { lexPython } from "./tokens.ts";

/** A string literal that may use either quote: its delimiters' offsets. */
export type QuoteSwap = { open: number; close: number };

const PREFIX = /^[rRbBuUfF]*/;

/** Single-quoted-style literals (not triple) with no quote character inside. */
export function quoteSwaps(target: string): QuoteSwap[] {
  const out: QuoteSwap[] = [];
  for (const t of lexPython(target)) {
    if (t.kind !== "string") continue;
    const text = target.slice(t.start, t.end);
    const open = t.start + (PREFIX.exec(text)?.[0].length ?? 0);
    const close = t.end - 1;
    const q = target[open];
    if ((q !== '"' && q !== "'") || close <= open || target[close] !== q)
      continue;
    if (target.startsWith(q.repeat(3), open)) continue;
    const body = target.slice(open + 1, close);
    if (body.includes('"') || body.includes("'") || body.includes("\n"))
      continue;
    out.push({ open, close });
  }
  return out;
}

/**
 * The swappable literals of each gap of a layout, gap-relative. The literals
 * are found in the whole text (setup and locked text included), so a gap
 * that starts or ends inside a string (a blank `x", "y` in `print("x", "y")`)
 * never mistakes a closing and an opening quote for one literal; only
 * literals wholly inside a gap may change quotes.
 */
export function gapQuoteSwaps(layout: LockedLayout): QuoteSwap[][] {
  const all = quoteSwaps(layout.text);
  return layout.gaps.map((g) =>
    all
      .filter((s) => s.open >= g.start && s.close < g.end)
      .map((s) => ({ open: s.open - g.start, close: s.close - g.start })),
  );
}

const other = (q: string) => (q === '"' ? "'" : '"');

/**
 * The target with each swappable literal in the quote style the document
 * typed at its opening delimiter. Lines line up (an on-track document
 * matches its target line by line); a line typed with different
 * indentation (an `else:` the editor is about to dedent) is shifted by it.
 */
export function adaptQuotes(
  target: string,
  swaps: readonly QuoteSwap[],
  doc: string,
): string {
  if (swaps.length === 0) return target;
  const tLines = target.split("\n");
  const dLines = doc.replace(/\r\n?/g, "\n").split("\n");
  let out: string[] | null = null;
  for (const s of swaps) {
    const p = offsetToPos(tLines, s.open);
    const d = dLines[p.line];
    if (d === undefined || isBlank(d)) continue;
    const shift = indentOf(d) - indentOf(tLines[p.line]!);
    const want = other(target[s.open]!);
    if (d[p.col + shift] !== want) continue;
    out ??= [...target];
    out[s.open] = want;
    out[s.close] = want;
  }
  return out ? out.join("") : target;
}

export type AltEvaluation = {
  /** the alternative in use: the first complete one, else the first on track */
  active: number;
  evaluations: Evaluation[];
  /** each alternative's target, quote style adapted to the document */
  targets: string[];
  /** still possible for what is typed (not off track) */
  possible: boolean[];
};

/**
 * `evaluate()` over several accepted answers. When none is possible, the
 * active one is `prefer` (the one in use before the mistake), else the one
 * that got furthest.
 */
export function evaluateAlternatives(
  doc: string,
  cursor: Cursor,
  targets: readonly string[],
  profile: EngineProfile = DEFAULT_PROFILE,
  opts: { swaps?: readonly (readonly QuoteSwap[])[]; prefer?: number } = {},
): AltEvaluation {
  const adapted = targets.map((t, k) =>
    opts.swaps ? adaptQuotes(t, opts.swaps[k] ?? [], doc) : t,
  );
  const evaluations = adapted.map((t) => evaluate(doc, cursor, t, profile));
  const possible = evaluations.map((e) => e.status !== "off-track");
  const active = pickAlternative(
    evaluations.map((e) => ({
      status: e.status,
      progress: e.progressIndex,
    })),
    opts.prefer,
  );
  return { active, evaluations, targets: adapted, possible };
}

/**
 * Which accepted answer is in use (the session and `evaluateAlternatives`
 * share it): the first complete one, else the first on track; when none
 * fits, `prefer` (the one in use before the mistake), else the one that got
 * furthest.
 */
export function pickAlternative(
  results: readonly { status: Evaluation["status"]; progress: number }[],
  prefer?: number,
): number {
  const complete = results.findIndex((r) => r.status === "complete");
  if (complete >= 0) return complete;
  const on = results.findIndex((r) => r.status !== "off-track");
  if (on >= 0) return on;
  if (prefer !== undefined && prefer >= 0 && prefer < results.length)
    return prefer;
  let best = 0;
  results.forEach((r, k) => {
    if (r.progress > results[best]!.progress) best = k;
  });
  return best;
}
