/** A tiny line chart of recent values; the last point is highlighted. */
export function Sparkline({
  values,
  width = 160,
  height = 36,
  label,
}: {
  values: readonly number[];
  width?: number;
  height?: number;
  label: string;
}) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [
    (i / (values.length - 1)) * (width - 6) + 3,
    height - 3 - ((v - min) / span) * (height - 6),
  ]);
  const last = pts[pts.length - 1]!;
  return (
    <svg
      width={width}
      height={height}
      role="img"
      aria-label={label}
      data-testid="sparkline"
      className="overflow-visible"
    >
      <polyline
        points={pts.map((p) => p.join(",")).join(" ")}
        fill="none"
        stroke="var(--sub)"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <circle cx={last[0]} cy={last[1]} r={3} fill="var(--main)" />
    </svg>
  );
}
