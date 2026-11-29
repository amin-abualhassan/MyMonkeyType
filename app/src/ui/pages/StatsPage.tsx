import { useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useContent } from "../../content/store.ts";
import { useData } from "../../data/store.ts";
import {
  calendar,
  charLabel,
  dailySeries,
  MASTERY_BUCKETS,
  masteryByKind,
  missedChars,
  recentAttempts,
  totals,
} from "../../practice/overview.ts";
import { fmt } from "../../practice/record.ts";
import { weaknessScore } from "../../practice/weakness.ts";
import { requestStart } from "../practice/run-actions.ts";
import { useStatsById } from "../practice/selection.ts";
import {
  CalendarGrid,
  ChartCard,
  DataTable,
  LineChart,
  RankBars,
  seqColor,
  StackedBars,
  NEUTRAL,
} from "../stats/charts.tsx";
import { useNow } from "../use-now.ts";
import { WeakSymbolsPanel } from "../stats/WeakSymbolsPanel.tsx";
import { SrPanel } from "../stats/SrPanel.tsx";
import { QuestionsPanel } from "../stats/QuestionsPanel.tsx";
import { DrillPanel } from "../stats/DrillPanel.tsx";
import { ListCoveragePanel } from "../stats/ListCoveragePanel.tsx";

const DAY = 24 * 60 * 60 * 1000;
const RANGES = {
  "30": "last 30 days",
  "90": "last 90 days",
  all: "all time",
} as const;
type RangeKey = keyof typeof RANGES;

/** "1h 05m", "12m 30s", "45s" */
export function duration(ms: number): string {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

const BUCKET_LABEL: Record<(typeof MASTERY_BUCKETS)[number], string> = {
  none: "not mastered",
  "0": "fade 0",
  "1": "fade 1",
  "2": "fade 2",
  "3": "fade 3",
};
const bucketColor = (b: (typeof MASTERY_BUCKETS)[number]) =>
  b === "none" ? NEUTRAL : seqColor(Number(b), 4);

/** Stats (§7.3): totals, progress over time, mastery, weak spots, history. */
export function StatsPage() {
  const [search, setSearch] = useSearchParams();
  const navigate = useNavigate();
  const loaded = useData((s) => s.loaded);
  const all = useData((s) => s.attempts);
  const snippets = useContent((s) => s.snippets);
  const statsById = useStatsById();
  // recompute "today" once a minute, not every second
  const minute = Math.floor(useNow() / 60_000);
  const range: RangeKey = (Object.keys(RANGES) as RangeKey[]).includes(
    search.get("range") as RangeKey,
  )
    ? (search.get("range") as RangeKey)
    : "30";

  const view = useMemo(() => {
    const now = minute * 60_000;
    const inRange =
      range === "all"
        ? all
        : all.filter(
            (a) => Date.parse(a.finishedAt) >= now - Number(range) * DAY,
          );
    const byId = new Map(snippets.map((s) => [s.id, s]));
    const kinds = [...new Set(snippets.map((s) => s.kind))];
    const weakest = [...statsById.entries()]
      .filter(([id]) => byId.has(id))
      .map(([id, st]) => ({ id, st, w: weaknessScore(st, now) }))
      .sort((a, b) => b.w - a.w)
      .slice(0, 10);
    return {
      now,
      byId,
      totals: totals(inRange, now),
      series: dailySeries(inRange),
      mastery: masteryByKind(
        snippets,
        (id) => statsById.get(id)?.mastered ?? null,
        kinds,
      ),
      missed: missedChars(inRange, 16),
      weeks: calendar(all, now, 26),
      recent: recentAttempts(all, 20),
      weakest,
    };
  }, [all, snippets, statsById, range, minute]);

  if (!loaded) {
    return (
      <section data-testid="page-stats" className="py-6 text-sub">
        loading history…
      </section>
    );
  }

  const t = view.totals;
  const tiles: [string, string, string][] = [
    ["time", "practice time", duration(t.activeMs)],
    ["attempts", "attempts", `${t.attempts}`],
    ["completed", "completed", `${t.completed}`],
    ["chars", "characters typed", t.chars.toLocaleString("en")],
    ["snippets", "snippets practised", `${t.snippets}`],
    ["days", "days practised", `${t.days}`],
    ["streak", "day streak", `${t.streak}`],
  ];
  const cpm = view.series
    .filter((p) => p.cpm !== null)
    .map((p) => ({ x: p.day, y: p.cpm! }));
  const acc = view.series
    .filter((p) => p.accuracy !== null)
    .map((p) => ({ x: p.day, y: p.accuracy! }));

  return (
    <section data-testid="page-stats" className="mmt-fade-in space-y-6 py-4">
      <div className="flex items-center gap-4">
        <h1 className="text-3xl text-text">stats</h1>
        <div className="ml-auto flex gap-1" role="group" aria-label="range">
          {(Object.keys(RANGES) as RangeKey[]).map((k) => (
            <button
              key={k}
              type="button"
              data-range={k}
              aria-pressed={range === k}
              onClick={() => setSearch(k === "30" ? {} : { range: k })}
              className={`rounded px-2 py-1 text-xs ${range === k ? "bg-main text-bg" : "bg-sub-alt text-sub hover:text-text"}`}
            >
              {RANGES[k]}
            </button>
          ))}
        </div>
      </div>

      {all.length === 0 && (
        <p className="text-sub" data-testid="stats-empty">
          No attempts yet.{" "}
          <Link to="/" className="text-main hover:underline">
            Practise something
          </Link>{" "}
          and your numbers show up here.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {tiles.map(([id, label, value]) => (
          <div key={id} className="rounded-lg bg-sub-alt/40 px-3 py-2">
            <div className="text-[11px] text-sub">{label}</div>
            <div
              className="font-code text-xl text-text tabular-nums"
              data-testid={`stat-${id}`}
            >
              {value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="speed (CPM, daily average)"
          testId="chart-cpm"
          table={
            <DataTable
              head={["day", "cpm"]}
              rows={cpm.map((p) => [p.x, fmt.cpm(p.y)])}
            />
          }
        >
          <LineChart points={cpm} format={fmt.cpm} label="CPM per day" />
        </ChartCard>
        <ChartCard
          title="accuracy (daily average)"
          testId="chart-accuracy"
          table={
            <DataTable
              head={["day", "accuracy"]}
              rows={acc.map((p) => [p.x, fmt.pct(p.y)])}
            />
          }
        >
          <LineChart
            points={acc}
            format={fmt.pct}
            label="accuracy per day"
            max={1}
          />
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="mastery by category"
          testId="chart-mastery"
          table={
            <DataTable
              head={[
                "category",
                ...MASTERY_BUCKETS.map((b) => BUCKET_LABEL[b]),
              ]}
              rows={view.mastery.map((k) => [
                k.kind,
                ...MASTERY_BUCKETS.map((b) => k.counts[b]),
              ])}
            />
          }
        >
          <StackedBars
            legend={MASTERY_BUCKETS.map((b) => ({
              label: BUCKET_LABEL[b],
              color: bucketColor(b),
            }))}
            rows={view.mastery.map((k) => ({
              label: k.kind,
              segments: MASTERY_BUCKETS.map((b) => ({
                key: b,
                label: BUCKET_LABEL[b],
                value: k.counts[b],
                color: bucketColor(b),
              })),
            }))}
          />
        </ChartCard>
        <ChartCard
          title="practice days (26 weeks)"
          testId="chart-calendar"
          table={
            <DataTable
              head={["day", "attempts"]}
              rows={view.weeks
                .flat()
                .filter((d) => d.count > 0)
                .map((d) => [d.day, d.count])}
            />
          }
        >
          <CalendarGrid weeks={view.weeks} />
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="most-missed characters"
          testId="chart-missed"
          table={
            <DataTable
              head={["character", "mistakes", "share"]}
              rows={view.missed.map((m) => [
                charLabel(m.char),
                m.count,
                fmt.pct(m.share),
              ])}
            />
          }
        >
          {view.missed.length === 0 ? (
            <p className="py-6 text-center text-xs text-sub">no mistakes yet</p>
          ) : (
            <RankBars
              color="var(--error)"
              rows={view.missed.map((m) => ({
                key: m.char,
                label: charLabel(m.char),
                value: m.count,
                note: fmt.pct(m.share),
              }))}
            />
          )}
        </ChartCard>

        <section
          className="min-w-0 rounded-lg bg-sub-alt/40 p-4"
          data-testid="stats-weakest"
        >
          <div className="mb-3 flex items-center">
            <h2 className="text-sm text-text">weakest snippets</h2>
            {view.weakest.length > 0 && (
              <button
                type="button"
                data-testid="practise-weakest"
                className="ml-auto rounded bg-main px-2 py-0.5 text-xs text-bg"
                onClick={() => {
                  const q = `ids=${view.weakest.map((w) => encodeURIComponent(w.id)).join(",")}&size=all&sort=weakest`;
                  requestStart(q);
                  void navigate(`/?${q}`);
                }}
              >
                practise these
              </button>
            )}
          </div>
          <ol className="space-y-1 text-sm">
            {view.weakest.map((w) => (
              <li
                key={w.id}
                data-weak={w.id}
                className="flex items-baseline gap-3"
              >
                <Link
                  to={`/?snippet=${encodeURIComponent(w.id)}`}
                  className="min-w-0 flex-1 truncate text-text hover:text-main"
                >
                  {view.byId.get(w.id)?.title ?? w.id}
                </Link>
                <span className="font-code text-xs text-sub">
                  {fmt.pct(w.st.recentAccuracy)} ·{" "}
                  {w.st.mastered < 0 ? "–" : `fade ${w.st.mastered}`}
                </span>
                <span className="w-10 text-right font-code text-xs text-main">
                  {Math.round(w.w * 100)}
                </span>
              </li>
            ))}
            {view.weakest.length === 0 && (
              <li className="text-xs text-sub">nothing practised yet</li>
            )}
          </ol>
        </section>
      </div>

      <SrPanel now={view.now} />

      <QuestionsPanel now={view.now} />

      <DrillPanel now={view.now} />

      <ListCoveragePanel />

      <WeakSymbolsPanel attempts={all} now={view.now} />

      <section
        className="rounded-lg bg-sub-alt/40 p-4"
        data-testid="stats-recent"
      >
        <h2 className="mb-3 text-sm text-text">recent attempts</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-sub">
              {[
                "when",
                "snippet",
                "cpm",
                "accuracy",
                "time",
                "fade",
                "mode",
              ].map((h) => (
                <th key={h} className="py-1 pr-3 font-normal">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="font-code text-xs">
            {view.recent.map((a) => (
              <tr key={a.id} data-attempt={a.id} className="text-text">
                <td className="py-0.5 pr-3 text-sub">
                  {new Date(a.finishedAt).toLocaleString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
                <td className="py-0.5 pr-3 font-ui text-sm">
                  <Link
                    to={`/?snippet=${encodeURIComponent(a.snippetId)}`}
                    className="hover:text-main"
                  >
                    {view.byId.get(a.snippetId)?.title ?? a.snippetId}
                  </Link>
                </td>
                <td className="py-0.5 pr-3">{fmt.cpm(a.cpm)}</td>
                <td className="py-0.5 pr-3">{fmt.pct(a.accuracy)}</td>
                <td className="py-0.5 pr-3">{fmt.time(a.activeMs)}</td>
                <td className="py-0.5 pr-3">{a.fadeLevel}</td>
                <td className="py-0.5 pr-3">
                  {a.mistakeMode}
                  {a.completed ? "" : " (submitted)"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </section>
  );
}
