/**
 * Ghost mask: for each target line, which columns the ghost layer shows,
 * hides because they are typed, hides because of fade, or shows as a shape
 * bar. Pure; the editor turns it into decorations.
 */
import type { Cursor } from "./evaluate.ts";
import type { TargetRange } from "./hints.ts";
import { indentOf, isBlank, lineStarts, rstrip } from "./text.ts";

export type LineMask = {
  /** columns [0, typedCols) are covered by typed text */
  typedCols: number;
  /** the rest of the line is faded out */
  faded: boolean;
  /** faded text is drawn as a faint bar instead of being invisible */
  shape: boolean;
  /** column ranges revealed by hints (shown even when faded) */
  revealed: [number, number][];
};

export type GhostInput = {
  docLines: readonly string[];
  cursor: Cursor;
  targetLines: readonly string[];
  fadeHidden: readonly boolean[];
  revealed: readonly TargetRange[];
  showShape: boolean;
};

function typedCols(input: GhostInput, i: number): number {
  const { docLines, cursor, targetLines } = input;
  const t = targetLines[i]!;
  if (i < cursor.line)
    return Math.min(rstrip(docLines[i] ?? "").length, t.length);
  if (i > cursor.line) return 0;
  const before = (docLines[i] ?? "").slice(0, cursor.col);
  if (isBlank(before)) return Math.min(before.length, indentOf(t));
  return Math.min(before.length, t.length);
}

export function ghostMask(input: GhostInput): LineMask[] {
  const starts = lineStarts(input.targetLines);
  return input.targetLines.map((t, i) => {
    const lineStart = starts[i]!;
    const lineEnd = lineStart + t.length;
    const revealed: [number, number][] = [];
    for (const r of input.revealed) {
      const s = Math.max(r.start, lineStart);
      const e = Math.min(r.end, lineEnd);
      if (s < e) revealed.push([s - lineStart, e - lineStart]);
    }
    const faded = Boolean(input.fadeHidden[i]);
    return {
      typedCols: typedCols(input, i),
      faded,
      shape: faded && input.showShape,
      revealed,
    };
  });
}

/** Stable key for a line mask, to update only changed lines. */
export function maskKey(m: LineMask): string {
  return `${m.typedCols}|${m.faded ? 1 : 0}${m.shape ? 1 : 0}|${m.revealed.map((r) => r.join("-")).join(",")}`;
}

// ---- Phase 2: the whole layout (locked ranges, fade styles, cloze) ----------

/** How the ghost draws a stretch of a line (no class = the plain ghost). */
export type GhostClass = "typed" | "hidden" | "shape" | "revealed";

export type GhostRun = { from: number; to: number; cls: GhostClass };

/** One line of the ghost: its runs and a key to skip unchanged lines. */
export type LineRuns = { runs: GhostRun[]; key: string };

export type LayoutGhostInput = {
  /** the layout text, split in lines (the ghost editor's content) */
  textLines: readonly string[];
  /** gaps as text offsets */
  gaps: readonly { start: number; end: number }[];
  /** per text line: columns [0, typedCols) are drawn by the editor above */
  typedCols: readonly number[];
  /** per text line: column ranges a fade hides */
  hidden: readonly (readonly [number, number][])[];
  /** text offsets revealed by hints */
  revealed: readonly TargetRange[];
  showShape: boolean;
  /** cloze: gap text is never shown (the editor draws placeholders) */
  blanks: boolean;
};

/**
 * Runs per line. Locked text and what is typed are drawn by the editor above
 * ("typed": invisible here); the ghost shows only gap targets, faded, shaped
 * or revealed per the fade. Cloze blanks are never shown here (the editor
 * draws their placeholders).
 */
export function layoutRuns(input: LayoutGhostInput): LineRuns[] {
  const starts = lineStarts(input.textLines);
  return input.textLines.map((t, i) => {
    const lineStart = starts[i]!;
    const cls = new Array<GhostClass | null>(t.length).fill("typed");
    for (const g of input.gaps) {
      const a = Math.max(g.start, lineStart) - lineStart;
      const b = Math.min(g.end, lineStart + t.length) - lineStart;
      for (let c = Math.max(0, a); c < b; c++)
        cls[c] = input.blanks ? "hidden" : null;
    }
    if (!input.blanks) {
      for (const [a, b] of input.hidden[i] ?? []) {
        for (let c = Math.max(0, a); c < Math.min(t.length, b); c++) {
          if (cls[c] === null) cls[c] = input.showShape ? "shape" : "hidden";
        }
      }
      for (const r of input.revealed) {
        const a = Math.max(r.start, lineStart) - lineStart;
        const b = Math.min(r.end, lineStart + t.length) - lineStart;
        for (let c = Math.max(0, a); c < b; c++)
          if (cls[c] !== "typed") cls[c] = "revealed";
      }
    }
    const typed = Math.min(input.typedCols[i] ?? 0, t.length);
    for (let c = 0; c < typed; c++) cls[c] = "typed";
    const runs: GhostRun[] = [];
    let c = 0;
    while (c < t.length) {
      const k = cls[c] ?? null;
      let e = c + 1;
      while (e < t.length && (cls[e] ?? null) === k) e++;
      if (k !== null) runs.push({ from: c, to: e, cls: k });
      c = e;
    }
    return {
      runs,
      key: runs.map((r) => `${r.from}-${r.to}${r.cls[0]}${r.cls[1]}`).join(","),
    };
  });
}

/** Phase 1 typed-column rule for one gap's lines (§4.2 caret semantics). */
export function gapTypedCols(
  docLines: readonly string[],
  cursor: Cursor,
  targetLines: readonly string[],
): number[] {
  return targetLines.map((_, i) =>
    typedCols(
      {
        docLines,
        cursor,
        targetLines,
        fadeHidden: [],
        revealed: [],
        showShape: false,
      },
      i,
    ),
  );
}
