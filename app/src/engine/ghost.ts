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
