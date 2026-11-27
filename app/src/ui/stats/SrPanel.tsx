/**
 * Stats: spaced repetition (docs/PLAN_PHASE2.md P2-5.3): a 30-day review
 * forecast, true retention over 7 / 30 / all days, cards by state and the
 * cards with the most lapses.
 */
import { useMemo } from "react";
import { Link } from "react-router";
import { useContent } from "../../content/store.ts";
import {
  forecast,
  stateCounts,
  trueRetention,
  type CardState,
} from "../../practice/srs.ts";
import { useCards } from "../practice/cards.ts";
import { ChartCard, DataTable, RankBars } from "./charts.tsx";

const STATES: CardState[] = [
  "new",
  "learning",
  "review",
  "suspended",
  "buried",
];
const pct = (x: number | null) =>
  x === null ? "–" : `${Math.round(x * 100)}%`;

export function SrPanel({ now }: { now: number }) {
  const cards = useCards();
  const snippets = useContent((s) => s.snippets);
  const view = useMemo(() => {
    const all = cards.all();
    const byId = new Map(snippets.map((s) => [s.id, s.title]));
    return {
      forecast: forecast(all, now, 30),
      retention: {
        "7 days": trueRetention(all, now, 7),
        "30 days": trueRetention(all, now, 30),
        all: trueRetention(all, now, null),
      },
      counts: stateCounts(all),
      lapses: [...all.values()]
        .filter((c) => c.lapses > 0)
        .sort((a, b) => b.lapses - a.lapses)
        .slice(0, 8)
        .map((c) => ({
          id: c.id,
          title: byId.get(c.id) ?? c.id,
          lapses: c.lapses,
        })),
    };
  }, [cards, snippets, now]);
  const max = Math.max(1, ...view.forecast);
  const day = (i: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  };
  return (
    <div className="grid gap-4 lg:grid-cols-2" data-testid="stats-sr">
      <ChartCard
        title="reviews due, next 30 days"
        testId="stats-forecast"
        table={
          <DataTable
            head={["day", "due"]}
            rows={view.forecast.map((n, i) => [day(i), String(n)])}
          />
        }
      >
        <svg
          viewBox="0 0 300 90"
          className="h-28 w-full"
          role="img"
          aria-label="reviews due per day"
        >
          {view.forecast.map((n, i) => {
            const h = (n / max) * 70;
            return (
              <g key={i} data-forecast={i} data-due={n}>
                <title>{`${day(i)}: ${n} due`}</title>
                <rect
                  x={i * 10 + 1}
                  y={80 - h}
                  width={8}
                  height={Math.max(n > 0 ? 1 : 0, h)}
                  rx={1.5}
                  fill="var(--main)"
                />
              </g>
            );
          })}
          <line
            x1="0"
            x2="300"
            y1="80.5"
            y2="80.5"
            stroke="var(--sub)"
            strokeOpacity="0.4"
          />
        </svg>
      </ChartCard>
      <section className="min-w-0 space-y-3 rounded-lg bg-sub-alt/40 p-4">
        <h2 className="text-sm text-text">cards</h2>
        <div
          className="flex flex-wrap gap-4 font-code text-sm"
          data-testid="stats-card-states"
        >
          {STATES.map((s) => (
            <div key={s}>
              <div className="text-xs text-sub">{s}</div>
              <div className="text-xl text-text" data-state={s}>
                {view.counts[s]}
              </div>
            </div>
          ))}
        </div>
        <div
          className="flex flex-wrap gap-4 font-code text-sm"
          data-testid="stats-retention"
        >
          {Object.entries(view.retention).map(([k, r]) => (
            <div key={k} data-window={k}>
              <div className="text-xs text-sub">true retention · {k}</div>
              <div className="text-xl text-text">
                {pct(r.retention)}{" "}
                <span className="text-xs text-sub">({r.reviews} reviews)</span>
              </div>
            </div>
          ))}
        </div>
        <div data-testid="stats-lapses">
          <h3 className="mb-1 text-xs text-sub">most lapses</h3>
          {view.lapses.length === 0 ? (
            <p className="text-xs text-sub">no lapses yet</p>
          ) : (
            <RankBars
              color="var(--error)"
              rows={view.lapses.map((l) => ({
                key: l.id,
                label: String(l.lapses),
                value: l.lapses,
                note: "",
              }))}
            />
          )}
          <ul className="mt-1 space-y-0.5 text-xs">
            {view.lapses.map((l) => (
              <li key={l.id}>
                <Link
                  to={`/library?sel=${encodeURIComponent(l.id)}&card=${encodeURIComponent(l.id)}`}
                  className="text-text hover:text-main"
                >
                  {l.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
