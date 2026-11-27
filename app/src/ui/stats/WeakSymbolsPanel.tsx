/**
 * Stats: weak symbols (docs/PLAN_PHASE2.md P2-4.2): the 20 characters and
 * bigrams you miss most (smoothed error rate, trend sparkline) and a
 * keyboard-style heat view of the most-missed characters.
 */
import { useMemo } from "react";
import { useNavigate } from "react-router";
import { useContent } from "../../content/store.ts";
import type { AttemptRecord } from "../../data/schema.ts";
import { weakSymbols, type WeakSymbol } from "../../practice/weak-symbols.ts";
import { Sparkline } from "../components/Sparkline.tsx";
import { requestStart } from "../practice/run-actions.ts";

/** US keyboard rows: each key with its shifted character. */
const ROWS: [string, string][][] = [
  [..."`1234567890-="].map(
    (k, i) => [k, "~!@#$%^&*()_+"[i]!] as [string, string],
  ),
  [..."qwertyuiop[]\\"].map(
    (k, i) => [k, "QWERTYUIOP{}|"[i]!] as [string, string],
  ),
  [..."asdfghjkl;'"].map((k, i) => [k, `ASDFGHJKL:"`[i]!] as [string, string]),
  [..."zxcvbnm,./"].map((k, i) => [k, "ZXCVBNM<>?"[i]!] as [string, string]),
];

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const shown = (s: string) => s.replace(/ /g, "␣");

export function WeakSymbolsPanel({
  attempts,
  now,
}: {
  attempts: readonly AttemptRecord[];
  now: number;
}) {
  const snippets = useContent((s) => s.snippets);
  const navigate = useNavigate();
  const weak = useMemo(() => {
    const byId = new Map(snippets.map((s) => [s.id, s]));
    return weakSymbols(attempts, (id) => byId.get(id), { now });
  }, [attempts, snippets, now]);
  const top: WeakSymbol[] = useMemo(
    () =>
      [...weak.chars, ...weak.bigrams]
        .filter((w) => w.errors > 0)
        .sort((a, b) => b.rate - a.rate)
        .slice(0, 20),
    [weak],
  );
  const rateOf = new Map(weak.chars.map((c) => [c.symbol, c]));
  const maxRate = Math.max(
    1e-9,
    ...weak.chars.filter((c) => c.errors > 0).map((c) => c.rate),
  );
  const heat = (k: string, shift: string) => {
    const a = rateOf.get(k);
    const b = rateOf.get(shift);
    const r = Math.max(a?.errors ? a.rate : 0, b?.errors ? b.rate : 0);
    return r / maxRate;
  };
  return (
    <section
      className="rounded-lg bg-sub-alt/40 p-4"
      data-testid="stats-weak-symbols"
    >
      <div className="mb-3 flex items-center gap-3">
        <h2 className="text-sm text-text">weak symbols</h2>
        <span className="text-xs text-sub">
          {weak.typedChars.toLocaleString("en")} characters typed · overall{" "}
          {pct(weak.overall)} missed
        </span>
        <button
          type="button"
          data-testid="practise-symbols"
          className="ml-auto rounded bg-main px-2 py-0.5 text-xs text-bg"
          onClick={() => {
            const q = "pmode=symbol-drill&stream=60s";
            requestStart(q);
            void navigate(`/?${q}`);
          }}
        >
          symbol drill
        </button>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_auto]">
        <table className="w-full text-sm" data-testid="weak-table">
          <thead>
            <tr className="text-left text-xs text-sub">
              {["symbol", "typed", "missed", "rate", "trend", "where"].map(
                (h) => (
                  <th key={h} className="py-1 pr-3 font-normal">
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody className="font-code text-xs">
            {top.map((w) => (
              <tr key={w.symbol} data-symbol={w.symbol} className="text-text">
                <td className="py-0.5 pr-3 text-base text-main">
                  {shown(w.symbol)}
                </td>
                <td className="py-0.5 pr-3">{Math.round(w.occurrences)}</td>
                <td className="py-0.5 pr-3">
                  {Math.round(w.errors * 10) / 10}
                </td>
                <td className="py-0.5 pr-3">{pct(w.rate)}</td>
                <td className="py-0.5 pr-3">
                  <span className="inline-flex items-center gap-1">
                    <Sparkline
                      values={w.series}
                      label={`${w.symbol} over 8 weeks`}
                    />
                    <span className="text-sub">
                      {w.trend === "worse"
                        ? "↑"
                        : w.trend === "better"
                          ? "↓"
                          : ""}
                    </span>
                  </span>
                </td>
                <td className="max-w-48 truncate py-0.5 pr-3 font-ui text-sub">
                  {w.snippets.join(", ")}
                </td>
              </tr>
            ))}
            {top.length === 0 && (
              <tr>
                <td className="py-1 text-xs text-sub" colSpan={6}>
                  no misses yet
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div
          className="space-y-1"
          data-testid="weak-keyboard"
          aria-label="most-missed keys"
        >
          {ROWS.map((row, r) => (
            <div
              key={r}
              className="flex gap-1"
              style={{ marginLeft: `${r * 0.6}rem` }}
            >
              {row.map(([k, shift]) => {
                const h = heat(k, shift);
                return (
                  <span
                    key={k}
                    data-key={k}
                    data-heat={h.toFixed(2)}
                    title={`${k} ${shift}`}
                    className="flex h-7 w-7 items-center justify-center rounded font-code text-xs text-text"
                    style={{
                      background:
                        h > 0
                          ? `color-mix(in srgb, var(--error) ${Math.round(15 + h * 75)}%, var(--sub-alt))`
                          : "var(--sub-alt)",
                    }}
                  >
                    {k}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
