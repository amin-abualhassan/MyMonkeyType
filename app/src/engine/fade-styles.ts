/**
 * Fade styles (docs/PLAN_PHASE2.md P2-1.3). Phase 1's levels 0–3 are the
 * "lines" style; three more hide parts of lines instead of whole lines. Pure:
 * each style gives, per target line, the column ranges the ghost hides.
 * Mastery and auto fade use the lines ladder only.
 */
import { fadeHiddenLines, type FadeLevel } from "./fade.ts";
import { indentOf, isBlank } from "./text.ts";
import { classifyTokens, type ApiVocab, type Token } from "./tokens.ts";

export const FADE_STYLES = [
  "lines",
  "identifiers",
  "first-letters",
  "blocks",
] as const;
export type FadeStyle = (typeof FADE_STYLES)[number];

export const FADE_STYLE_LABELS: Record<FadeStyle, string> = {
  lines: "lines",
  identifiers: "identifiers",
  "first-letters": "first letters",
  blocks: "blocks",
};

/** Column ranges [from, to) hidden on one line. */
export type ColRanges = [number, number][];

/** A style counts as recall (spaced repetition) when it hides this share of the characters. */
export const RECALL_SHARE = 0.3;

const NAME_CLASSES = new Set<Token["cls"]>([
  "identifier",
  "parameter",
  "method-call",
  "builtin-call",
  "stdlib-call",
]);
const FIRST_LETTER_CLASSES = new Set<Token["cls"]>([
  ...NAME_CLASSES,
  "keyword",
  "number",
  "string",
]);

function perLine(target: string): ColRanges[] {
  return target.split("\n").map(() => []);
}

function lineStartsOf(target: string): number[] {
  const starts = [0];
  for (let i = 0; i < target.length; i++)
    if (target[i] === "\n") starts.push(i + 1);
  return starts;
}

/** Adds a token's [from, to) (text offsets, one line) to the per-line ranges. */
function hideSpan(
  out: ColRanges[],
  starts: readonly number[],
  line: number,
  from: number,
  to: number,
): void {
  if (to <= from) return;
  out[line]!.push([from - starts[line]!, to - starts[line]!]);
}

/** Phase 1 levels as column ranges: a hidden line hides everything after its indentation. */
export function linesMask(
  target: string,
  level: FadeLevel,
  seed: number,
): ColRanges[] {
  const lines = target.split("\n");
  const hidden = fadeHiddenLines(target, level, seed);
  return lines.map((l, i) =>
    hidden[i] && !isBlank(l) ? [[indentOf(l), l.length]] : [],
  );
}

/** Names hidden; keywords, operators, brackets, literals and structure stay. */
export function identifiersMask(
  target: string,
  tokens: readonly Token[] = classifyTokens(target),
): ColRanges[] {
  const out = perLine(target);
  const starts = lineStartsOf(target);
  for (const t of tokens) {
    if (NAME_CLASSES.has(t.cls)) hideSpan(out, starts, t.line, t.start, t.end);
  }
  return out;
}

/** Only the first character of each name, keyword and literal shows. */
export function firstLettersMask(
  target: string,
  tokens: readonly Token[] = classifyTokens(target),
): ColRanges[] {
  const out = perLine(target);
  const starts = lineStartsOf(target);
  for (const t of tokens) {
    if (!FIRST_LETTER_CLASSES.has(t.cls)) continue;
    // a string token may span lines (triple quotes): hide per line
    let from = t.start + 1;
    for (let line = t.line; from < t.end; line++) {
      const lineEnd = (starts[line + 1] ?? target.length + 1) - 1;
      hideSpan(out, starts, line, from, Math.min(t.end, lineEnd));
      from = starts[line + 1] ?? t.end;
    }
  }
  return out;
}

/** A block: body lines [first, last] of a function or a top-level for/while/if. */
export type Block = { header: number; first: number; last: number };

const BLOCK_HEADER = /^\s*(?:async\s+)?(def|for|while|if)\b/;

/**
 * The logical blocks of a snippet: every function body, and every
 * for/while/if body not nested inside another for/while/if.
 */
export function findBlocks(target: string): Block[] {
  const lines = target.split("\n");
  const blocks: Block[] = [];
  // headers of enclosing loops/ifs, by indentation
  const open: { indent: number; loop: boolean }[] = [];
  lines.forEach((line, i) => {
    if (isBlank(line)) return;
    const ind = indentOf(line);
    while (open.length > 0 && open[open.length - 1]!.indent >= ind) open.pop();
    const m = BLOCK_HEADER.exec(line);
    if (!m || !/:\s*$/.test(line.replace(/#.*$/, "").trimEnd())) return;
    const isDef = m[1] === "def";
    const insideLoop = open.some((o) => o.loop);
    open.push({ indent: ind, loop: !isDef });
    if (!isDef && insideLoop) return;
    // the body: following lines indented deeper (blank lines inside count)
    let last = i;
    for (let j = i + 1; j < lines.length; j++) {
      if (isBlank(lines[j]!)) continue;
      if (indentOf(lines[j]!) <= ind) break;
      last = j;
    }
    if (last > i) blocks.push({ header: i, first: i + 1, last });
  });
  return blocks;
}

/** One block hidden (rotating across attempts); without blocks, the whole snippet. */
export function blocksMask(target: string, blockIndex: number): ColRanges[] {
  const lines = target.split("\n");
  const blocks = findBlocks(target);
  const n = blocks.length;
  const pick: Block =
    n > 0
      ? blocks[(((blockIndex % n) + n) % n) as number]!
      : { header: -1, first: 0, last: lines.length - 1 };
  return lines.map((l, i) =>
    i >= pick.first && i <= pick.last && !isBlank(l)
      ? [[indentOf(l), l.length]]
      : [],
  );
}

export type FadeOptions = {
  level: FadeLevel;
  seed: number;
  /** blocks style: which block (rotates with the attempts of this style) */
  blockIndex?: number;
  api?: ApiVocab;
};

/** The hidden columns of each target line for a fade style. */
export function fadeMask(
  target: string,
  style: FadeStyle,
  opts: FadeOptions,
): ColRanges[] {
  switch (style) {
    case "lines":
      return linesMask(target, opts.level, opts.seed);
    case "identifiers":
      return identifiersMask(target, classifyTokens(target, { api: opts.api }));
    case "first-letters":
      return firstLettersMask(
        target,
        classifyTokens(target, { api: opts.api }),
      );
    case "blocks":
      return blocksMask(target, opts.blockIndex ?? 0);
  }
}

/** Share of the non-space characters a mask hides (P2-1.3's 30% rule). */
export function hiddenShare(
  target: string,
  mask: readonly ColRanges[],
): number {
  const lines = target.split("\n");
  let total = 0;
  let hidden = 0;
  lines.forEach((l, i) => {
    const cover = new Array<boolean>(l.length).fill(false);
    for (const [a, b] of mask[i] ?? []) {
      for (let c = Math.max(0, a); c < Math.min(l.length, b); c++)
        cover[c] = true;
    }
    for (let c = 0; c < l.length; c++) {
      if (l[c] === " ") continue;
      total++;
      if (cover[c]) hidden++;
    }
  });
  return total === 0 ? 0 : hidden / total;
}
