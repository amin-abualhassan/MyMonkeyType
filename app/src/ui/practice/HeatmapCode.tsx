import { useMemo } from "react";
import type { AttemptRecord } from "../../data/schema.ts";
import { heatmap, type HeatMark } from "../../practice/heatmap.ts";

const CLASS: Record<HeatMark, string> = {
  error: "heat-error",
  hesitation: "heat-hesitation",
  hint: "heat-hint",
};

/** The target code with errors (red), hesitations (amber) and hints (underlined). */
export function HeatmapCode({
  target,
  attempt,
  lineProps,
  dim,
}: {
  target: string;
  attempt: Pick<AttemptRecord, "errors" | "hesitations" | "hints">;
  /** line selection (P2-2 "Select lines…") */
  lineProps?: (i: number) => object;
  /** lines outside a practised chunk are dimmed */
  dim?: { first: number; last: number } | null;
}) {
  const rows = useMemo(() => heatmap(target, attempt), [target, attempt]);
  return (
    <pre
      data-testid="heatmap"
      className="overflow-x-auto rounded-lg bg-sub-alt p-4 font-code text-sm leading-6 text-sub"
    >
      {rows.map((row, i) => (
        <div
          key={i}
          {...(lineProps?.(i) ?? {})}
          className={
            dim && (i < dim.first || i > dim.last) ? "opacity-40" : undefined
          }
        >
          {row.map((cell, j) => {
            const last = j === row.length - 1;
            if (cell.marks.length === 0)
              return last ? null : <span key={j}>{cell.ch}</span>;
            return (
              <span
                key={j}
                data-heat={cell.marks.join(" ")}
                title={cell.detail.join("\n")}
                className={cell.marks.map((m) => CLASS[m]).join(" ")}
              >
                {last ? "⏎" : cell.ch}
              </span>
            );
          })}
        </div>
      ))}
    </pre>
  );
}
