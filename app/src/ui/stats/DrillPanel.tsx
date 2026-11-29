/**
 * Stats: syntax drills (Phase 2.5, D4.3): sets done out of the total, solid
 * items over time, the most-missed drills and the average time to the first
 * key for each set.
 */
import { useMemo } from "react";
import { Link } from "react-router";
import { useContent } from "../../content/store.ts";
import {
  mostMissed,
  setProgress,
  solidOverTime,
} from "../../practice/drills.ts";
import { useCards } from "../practice/cards.ts";
import { useDrillProgress } from "../practice/drill-progress.ts";
import {
  ChartCard,
  countAxisMax,
  DataTable,
  LineChart,
  RankBars,
} from "./charts.tsx";

const secs = (ms: number | null) =>
  ms === null ? "–" : `${(ms / 1000).toFixed(1)} s`;

export function DrillPanel({ now }: { now: number }) {
  const progress = useDrillProgress();
  const cards = useCards();
  const snippets = useContent((s) => s.snippets);
  const view = useMemo(() => {
    const titles = new Map(snippets.map((s) => [s.id, s.title]));
    const sets = progress.sets.map((s) =>
      setProgress(s, progress.items, cards.card, now),
    );
    return {
      sets,
      done: sets.filter((s) => s.done).length,
      solid: progress.solid.size,
      series: solidOverTime(progress.items, now, 30),
      missed: mostMissed(progress.items, 8).map((p) => ({
        ...p,
        title: titles.get(p.id) ?? p.id,
      })),
    };
  }, [progress, cards, snippets, now]);
  if (progress.sets.length === 0) return null;
  const day = (d: string) =>
    new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
    });
  return (
    <div className="grid gap-4 lg:grid-cols-2" data-testid="stats-drills">
      <ChartCard
        title="syntax drills: solid items, last 30 days"
        testId="stats-drill-solid"
        aside={
          <span
            className="font-code text-xs text-sub"
            data-testid="stats-drill-sets"
          >
            {view.done} / {view.sets.length} sets done · {view.solid} /{" "}
            {progress.ids.length} items solid
          </span>
        }
        table={
          <DataTable
            head={["day", "solid"]}
            rows={view.series.map((p) => [day(p.day), String(p.solid)])}
          />
        }
      >
        <LineChart
          points={view.series.map((p) => ({ x: day(p.day), y: p.solid }))}
          format={(y) => String(Math.round(y))}
          label="solid drill items"
          min={0}
          max={countAxisMax(view.series.map((p) => p.solid))}
        />
      </ChartCard>
      <section className="min-w-0 space-y-3 rounded-lg bg-sub-alt/40 p-4">
        <div data-testid="stats-drill-missed">
          <h2 className="mb-1 text-sm text-text">most-missed drills</h2>
          {view.missed.length === 0 ? (
            <p className="text-xs text-sub">no misses yet</p>
          ) : (
            <>
              <RankBars
                color="var(--error)"
                rows={view.missed.map((m) => ({
                  key: m.id,
                  label: String(m.misses),
                  value: m.misses,
                  note: `${m.attempts} tries`,
                }))}
              />
              <ul className="mt-1 space-y-0.5 text-xs">
                {view.missed.map((m) => (
                  <li key={m.id}>
                    <Link
                      to={`/library?sel=${encodeURIComponent(m.id)}`}
                      className="text-text hover:text-main"
                    >
                      {m.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div data-testid="stats-drill-first-key">
          <h3 className="mb-1 text-xs text-sub">
            average time to the first key, per set
          </h3>
          <DataTable
            head={["set", "solid", "first key"]}
            rows={view.sets.map((s) => [
              s.set.title,
              `${s.solid}/${s.items}${s.done ? " ✓" : ""}`,
              secs(s.avgFirstKeyMs),
            ])}
          />
        </div>
      </section>
    </div>
  );
}
