/**
 * Stats → Questions (question track S7): accuracy and time to answer by
 * type and by topic, the concept forecast and true retention (the card
 * functions shared with the typing cards), and the top misconceptions.
 */
import { useMemo } from "react";
import { useData } from "../../data/store.ts";
import {
  questionStatsOverview,
  typeOrder,
  type Bucket,
} from "../../practice/question-stats.ts";
import { forecast, stateCounts, trueRetention } from "../../practice/srs.ts";
import { InlineText } from "../components/PromptText.tsx";
import { useConceptCards, useConcepts } from "../questions/concept-cards.ts";
import { TYPE_LABELS } from "../questions/QuestionView.tsx";
import { ChartCard, DataTable } from "./charts.tsx";

const pct = (r: number, n: number) =>
  n ? `${Math.round((r / n) * 100)}%` : "–";
const secs = (ms: number | null) =>
  ms === null ? "–" : `${(ms / 1000).toFixed(1)} s`;

function Bars({
  rows,
  label,
}: {
  rows: Bucket[];
  label: (k: string) => string;
}) {
  return (
    <ul className="space-y-1">
      {rows.map((b) => (
        <li
          key={b.key}
          className="flex items-center gap-3 text-xs"
          data-bucket={b.key}
        >
          <span className="w-32 shrink-0 truncate text-text">
            {label(b.key)}
          </span>
          <div className="h-3 flex-1 rounded bg-sub-alt">
            <div
              className="h-full rounded"
              style={{
                width: `${b.answered ? (b.right / b.answered) * 100 : 0}%`,
                background: "var(--main)",
              }}
            />
          </div>
          <span className="w-28 text-right font-code text-sub" data-col="acc">
            {pct(b.right, b.answered)} · {b.answered} · {secs(b.medianMs)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function QuestionsPanel({ now }: { now: number }) {
  const attempts = useData((s) => s.questionAttempts);
  const concepts = useConcepts();
  const cards = useConceptCards();
  const view = useMemo(() => {
    const all = cards.all();
    return {
      o: questionStatsOverview(attempts, concepts),
      forecast: forecast(all, now, 14),
      retention: trueRetention(all, now, 30),
      counts: stateCounts(all),
    };
  }, [attempts, concepts, cards, now]);
  const { o } = view;
  const byType = [...o.byType].sort(
    (a, b) => typeOrder(a.key) - typeOrder(b.key),
  );
  const max = Math.max(1, ...view.forecast);
  return (
    <div className="grid gap-4 lg:grid-cols-2" data-testid="stats-questions">
      <ChartCard
        title={`questions · ${pct(o.right, o.answered)} right on the first try (${o.answered})`}
        testId="stats-q-types"
        table={
          <DataTable
            head={["type", "answered", "right", "median time"]}
            rows={byType.map((b) => [
              TYPE_LABELS[b.key as keyof typeof TYPE_LABELS] ?? b.key,
              b.answered,
              pct(b.right, b.answered),
              secs(b.medianMs),
            ])}
          />
        }
      >
        {o.answered === 0 ? (
          <p className="text-xs text-sub">no questions answered yet</p>
        ) : (
          <Bars
            rows={byType}
            label={(k) => TYPE_LABELS[k as keyof typeof TYPE_LABELS] ?? k}
          />
        )}
      </ChartCard>
      <ChartCard
        title="by topic"
        testId="stats-q-topics"
        table={
          <DataTable
            head={["topic", "answered", "right", "median time"]}
            rows={o.byTopic.map((b) => [
              b.key,
              b.answered,
              pct(b.right, b.answered),
              secs(b.medianMs),
            ])}
          />
        }
      >
        {o.byTopic.length === 0 ? (
          <p className="text-xs text-sub">no questions answered yet</p>
        ) : (
          <Bars rows={o.byTopic.slice(0, 12)} label={(k) => k} />
        )}
      </ChartCard>
      <section
        className="min-w-0 space-y-3 rounded-lg bg-sub-alt/40 p-4"
        data-testid="stats-q-cards"
      >
        <h2 className="text-sm text-text">concepts</h2>
        <div className="flex flex-wrap gap-4 font-code text-sm">
          {(["new", "learning", "review", "suspended", "buried"] as const).map(
            (s) => (
              <div key={s}>
                <div className="text-xs text-sub">{s}</div>
                <div className="text-xl text-text" data-state={s}>
                  {view.counts[s]}
                </div>
              </div>
            ),
          )}
          <div data-testid="stats-q-retention">
            <div className="text-xs text-sub">true retention · 30 days</div>
            <div className="text-xl text-text">
              {view.retention.retention === null
                ? "–"
                : `${Math.round(view.retention.retention * 100)}%`}{" "}
              <span className="text-xs text-sub">
                ({view.retention.reviews} reviews)
              </span>
            </div>
          </div>
        </div>
        <div>
          <h3 className="mb-1 text-xs text-sub">concepts due, next 14 days</h3>
          <svg
            viewBox="0 0 140 50"
            className="h-16 w-full"
            role="img"
            aria-label="concepts due per day"
            data-testid="stats-q-forecast"
          >
            {view.forecast.map((n, i) => {
              const h = (n / max) * 40;
              return (
                <rect
                  key={i}
                  data-due={n}
                  x={i * 10 + 1}
                  y={44 - h}
                  width={8}
                  height={Math.max(n > 0 ? 1 : 0, h)}
                  rx={1.5}
                  fill="var(--main)"
                >
                  <title>{`day ${i}: ${n} due`}</title>
                </rect>
              );
            })}
          </svg>
        </div>
      </section>
      <section
        className="min-w-0 space-y-2 rounded-lg bg-sub-alt/40 p-4"
        data-testid="stats-misconceptions"
      >
        <h2 className="text-sm text-text">top misconceptions</h2>
        {o.misconceptions.length === 0 ? (
          <p className="text-xs text-sub">no wrong options picked yet</p>
        ) : (
          <ol className="space-y-2 text-xs">
            {o.misconceptions.map((m) => (
              <li
                key={`${m.questionId}#${m.option}`}
                data-misconception={`${m.questionId}#${m.option}`}
              >
                <div className="flex items-baseline gap-2">
                  <span className="font-code text-error">{m.count}×</span>
                  <span className="font-code text-text">{m.label}</span>
                  <span className="ml-auto text-sub">{m.conceptTitle}</span>
                </div>
                {m.why && (
                  <p className="text-sub">
                    <InlineText text={m.why} />
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
