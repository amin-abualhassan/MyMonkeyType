/**
 * Small themed charts for the stats page. Colours come from the active
 * theme only: one series in `main`, magnitude as `main` mixed toward the
 * background (one hue, light to dark), mistakes in `error`; text stays in
 * text tokens. Every chart has a hover tooltip and a table view.
 */
import { useState, type ReactNode } from "react";

/** "nothing" in a sequential scale: a neutral grey that reads on the cards */
export const NEUTRAL = "color-mix(in srgb, var(--sub) 30%, transparent)";

/** Sequential step k of n in the theme's main colour (k = 0 is the faintest). */
export function seqColor(k: number, n: number): string {
  const pct = Math.round(30 + (70 * k) / Math.max(1, n - 1));
  return `color-mix(in srgb, var(--main) ${pct}%, var(--bg))`;
}

export function ChartCard({
  title,
  testId,
  children,
  table,
  aside,
}: {
  title: string;
  testId: string;
  children: ReactNode;
  /** the same data as a table (accessibility, exact values) */
  table: ReactNode;
  aside?: ReactNode;
}) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section
      className="min-w-0 rounded-lg bg-sub-alt/40 p-4"
      data-testid={testId}
    >
      <div className="mb-3 flex items-center gap-3">
        <h2 className="text-sm text-text">{title}</h2>
        {aside}
        <button
          type="button"
          className="ml-auto rounded px-1.5 text-[11px] text-sub hover:text-text"
          data-testid={`${testId}-table-toggle`}
          aria-pressed={asTable}
          onClick={() => setAsTable((t) => !t)}
        >
          {asTable ? "chart" : "table"}
        </button>
      </div>
      {asTable ? (
        <div className="max-h-72 overflow-auto text-xs">{table}</div>
      ) : (
        children
      )}
    </section>
  );
}

export function DataTable({
  head,
  rows,
}: {
  head: string[];
  rows: (string | number)[][];
}) {
  return (
    <table className="w-full font-code">
      <thead>
        <tr className="text-left text-sub">
          {head.map((h) => (
            <th key={h} className="py-1 pr-3 font-normal">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="text-text">
            {r.map((c, j) => (
              <td key={j} className="py-0.5 pr-3">
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Tooltip({
  x,
  y,
  children,
}: {
  /** px, or any CSS length (e.g. a percentage of the chart) */
  x: number | string;
  y: number | string;
  children: ReactNode;
}) {
  return (
    <div
      role="tooltip"
      data-testid="chart-tooltip"
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded bg-bg px-2 py-1 font-code text-[11px] whitespace-nowrap text-text shadow-lg ring-1 ring-sub-alt"
      style={{ left: x, top: y, marginTop: -8 }}
    >
      {children}
    </div>
  );
}

/**
 * The y range of a line chart: the data's, or the fixed min/max given.
 * A flat series (one day, or the same value every day) gets room around it,
 * so the line sits mid-chart and the three ticks differ.
 */
export function yDomain(
  ys: readonly number[],
  min?: number,
  max?: number,
): [number, number] {
  let lo = min ?? Math.min(...ys);
  let hi = max ?? Math.max(...ys);
  if (hi - lo < 1e-9) {
    const pad = Math.max(Math.abs(hi) * 0.1, 1e-3);
    if (max === undefined) hi += pad;
    if (min === undefined) lo -= max === undefined ? pad : 2 * pad;
  }
  return [lo, hi];
}

/**
 * The top of a count axis from 0: an even whole number, at least 2, so the
 * three ticks (0, half, top) are all whole (screens review: a series of
 * zeros read "0, 0, 0").
 */
export function countAxisMax(ys: readonly number[]): number {
  const peak = Math.ceil(Math.max(0, ...ys));
  return Math.max(2, peak + (peak % 2));
}

const W = 520;
const H = 160;
const PAD = { l: 40, r: 12, t: 12, b: 22 };

/** One series over time; hover shows a crosshair and the point's value. */
export function LineChart({
  points,
  format,
  label,
  min,
  max,
}: {
  points: { x: string; y: number }[];
  format: (y: number) => string;
  label: string;
  min?: number;
  max?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  if (points.length === 0) {
    return <p className="py-10 text-center text-xs text-sub">no data yet</p>;
  }
  const [lo, hi] = yDomain(
    points.map((p) => p.y),
    min,
    max,
  );
  const span = hi - lo;
  const px = (i: number) =>
    points.length === 1
      ? (PAD.l + W - PAD.r) / 2
      : PAD.l + (i / (points.length - 1)) * (W - PAD.l - PAD.r);
  const py = (y: number) => PAD.t + (1 - (y - lo) / span) * (H - PAD.t - PAD.b);
  const ticks = [lo, lo + span / 2, hi];
  const h = hover === null ? null : points[hover]!;
  return (
    <div className="relative" onMouseLeave={() => setHover(null)}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label={label}
      >
        {ticks.map((t) => (
          <g key={`tick-${t}`}>
            <line
              x1={PAD.l}
              x2={W - PAD.r}
              y1={py(t)}
              y2={py(t)}
              stroke="var(--sub-alt)"
              strokeWidth={1}
            />
            <text
              x={PAD.l - 6}
              y={py(t) + 3}
              textAnchor="end"
              fontSize={10}
              fill="var(--sub)"
            >
              {format(t)}
            </text>
          </g>
        ))}
        <text x={PAD.l} y={H - 4} fontSize={10} fill="var(--sub)">
          {points[0]!.x}
        </text>
        {points.length > 1 && (
          <text
            x={W - PAD.r}
            y={H - 4}
            fontSize={10}
            fill="var(--sub)"
            textAnchor="end"
          >
            {points[points.length - 1]!.x}
          </text>
        )}
        {hover !== null && (
          <line
            x1={px(hover)}
            x2={px(hover)}
            y1={PAD.t}
            y2={H - PAD.b}
            stroke="var(--sub)"
            strokeWidth={1}
            strokeDasharray="3 3"
          />
        )}
        <polyline
          points={points.map((p, i) => `${px(i)},${py(p.y)}`).join(" ")}
          fill="none"
          stroke="var(--main)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {points.map((p, i) => (
          <circle
            key={p.x}
            cx={px(i)}
            cy={py(p.y)}
            r={hover === i ? 5 : points.length > 40 ? 0 : 4}
            fill="var(--main)"
            stroke="var(--bg)"
            strokeWidth={2}
          />
        ))}
        {points.map((p, i) => {
          const w = (W - PAD.l - PAD.r) / Math.max(1, points.length - 1);
          return (
            <rect
              key={`hit-${p.x}`}
              data-point={p.x}
              x={px(i) - w / 2}
              y={0}
              width={w}
              height={H}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
            />
          );
        })}
      </svg>
      {h && hover !== null && (
        <Tooltip x={`${(px(hover) / W) * 100}%`} y={`${(py(h.y) / H) * 100}%`}>
          {h.x}: {format(h.y)}
        </Tooltip>
      )}
    </div>
  );
}

export type Segment = {
  key: string;
  label: string;
  value: number;
  color: string;
};

/** Horizontal stacked bars (one row per category), 2px gaps, legend on top. */
export function StackedBars({
  rows,
  legend,
}: {
  rows: { label: string; segments: Segment[] }[];
  legend: { label: string; color: string }[];
}) {
  const [hover, setHover] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3 text-[11px] text-sub">
        {legend.map((l) => (
          <span key={l.label} className="flex items-center gap-1">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ background: l.color }}
            />
            {l.label}
          </span>
        ))}
      </div>
      {rows.map((r) => {
        const total = r.segments.reduce((n, s) => n + s.value, 0) || 1;
        return (
          <div
            key={r.label}
            className="flex items-center gap-3"
            data-row={r.label}
          >
            <span className="w-28 shrink-0 truncate text-xs text-text">
              {r.label}
            </span>
            <div className="relative flex h-4 flex-1 gap-[2px]">
              {r.segments
                .filter((s) => s.value > 0)
                .map((s, i, shown) => {
                  const id = `${r.label}|${s.key}`;
                  return (
                    <div
                      key={s.key}
                      data-segment={s.key}
                      className={`relative h-full ${i === 0 ? "rounded-l" : ""} ${i === shown.length - 1 ? "rounded-r" : ""}`}
                      style={{
                        width: `${(s.value / total) * 100}%`,
                        background: s.color,
                        outline:
                          hover === id ? "2px solid var(--text)" : undefined,
                      }}
                      onMouseEnter={() => setHover(id)}
                      onMouseLeave={() => setHover(null)}
                    >
                      {hover === id && (
                        <Tooltip x="50%" y={0}>
                          {r.label} · {s.label}: {s.value}
                        </Tooltip>
                      )}
                    </div>
                  );
                })}
            </div>
            <span className="w-10 text-right font-code text-xs text-sub">
              {total}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Bars for a ranked list (one hue), value and share as text. */
export function RankBars({
  rows,
  color,
}: {
  rows: { key: string; label: ReactNode; value: number; note: string }[];
  color: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-1">
      {rows.map((r) => (
        <li key={r.key} className="flex items-center gap-3" data-rank={r.key}>
          <span className="w-8 shrink-0 text-center font-code text-sm text-text">
            {r.label}
          </span>
          <div className="h-3 flex-1">
            <div
              className="h-full rounded-r"
              style={{ width: `${(r.value / max) * 100}%`, background: color }}
              title={`${r.value} (${r.note})`}
            />
          </div>
          <span className="w-20 text-right font-code text-xs text-sub">
            {r.value} · {r.note}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** GitHub-style practice calendar: columns are weeks, rows Monday..Sunday. */
export function CalendarGrid({
  weeks,
}: {
  weeks: { day: string; count: number; future: boolean }[][];
}) {
  const [hover, setHover] = useState<{
    day: string;
    count: number;
    x: number;
    y: number;
  } | null>(null);
  const level = (n: number) =>
    n === 0 ? -1 : n === 1 ? 0 : n <= 3 ? 1 : n <= 6 ? 2 : 3;
  const cell = 12;
  const gap = 2;
  return (
    <div
      className="relative overflow-x-auto"
      onMouseLeave={() => setHover(null)}
    >
      <svg
        width={weeks.length * (cell + gap)}
        height={7 * (cell + gap)}
        role="img"
        aria-label="practice days"
      >
        {weeks.map((col, w) =>
          col.map((d, i) => {
            const l = level(d.count);
            return (
              <rect
                key={d.day}
                data-day={d.day}
                data-count={d.count}
                x={w * (cell + gap)}
                y={i * (cell + gap)}
                width={cell}
                height={cell}
                rx={2}
                fill={
                  d.future ? "transparent" : l < 0 ? NEUTRAL : seqColor(l, 4)
                }
                onMouseEnter={() =>
                  !d.future &&
                  setHover({
                    day: d.day,
                    count: d.count,
                    x: w * (cell + gap) + cell / 2,
                    y: i * (cell + gap),
                  })
                }
              />
            );
          }),
        )}
      </svg>
      {hover && (
        <Tooltip x={hover.x} y={hover.y}>
          {hover.day}: {hover.count} attempt{hover.count === 1 ? "" : "s"}
        </Tooltip>
      )}
      <div className="mt-2 flex items-center gap-1 text-[11px] text-sub">
        less
        {[-1, 0, 1, 2, 3].map((l) => (
          <span
            key={l}
            className="h-2.5 w-2.5 rounded-sm"
            style={{ background: l < 0 ? NEUTRAL : seqColor(l, 4) }}
          />
        ))}
        more
      </div>
    </div>
  );
}
