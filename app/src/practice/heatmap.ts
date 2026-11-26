/**
 * The results heatmap (§5.2): which target characters had errors,
 * hesitations (a long pause before them) or hint reveals. Pure.
 */
import type { AttemptRecord } from "../data/schema.ts";

export type HeatMark = "error" | "hesitation" | "hint";
export type HeatCell = { ch: string; marks: HeatMark[]; detail: string[] };

/** One row of cells per target line. Marks past a line's end attach to its last cell (Enter). */
export function heatmap(
  target: string,
  attempt: Pick<AttemptRecord, "errors" | "hesitations" | "hints">,
): HeatCell[][] {
  const rows: HeatCell[][] = target
    .split("\n")
    .map((line) => [...line, "⏎"].map((ch) => ({ ch, marks: [], detail: [] })));
  const at = (line: number, col: number): HeatCell | undefined => {
    const row = rows[line];
    if (!row) return undefined;
    return row[Math.min(col, row.length - 1)];
  };
  const add = (line: number, col: number, mark: HeatMark, detail: string) => {
    const cell = at(line, col);
    if (!cell) return;
    if (!cell.marks.includes(mark)) cell.marks.push(mark);
    cell.detail.push(detail);
  };
  for (const e of attempt.errors) {
    add(
      e.line,
      e.col,
      "error",
      `typed ${JSON.stringify(e.typed)}, expected ${JSON.stringify(e.expected)}`,
    );
  }
  for (const h of attempt.hesitations)
    add(h.line, h.col, "hesitation", `paused ${(h.ms / 1000).toFixed(1)}s`);
  for (const h of attempt.hints) add(h.line, h.col, "hint", `hint (${h.kind})`);
  return rows;
}
