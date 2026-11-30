/**
 * Library → Concepts (question track S7): one row per concept with its
 * topic, its questions by type, its card state and due date, your accuracy
 * and when you last practised it; filters by question type, topic, state,
 * difficulty, tag and misconception. A row opens a drawer listing its
 * questions with your numbers for each, and "Practise this concept".
 */
import { Fragment, useMemo, useState } from "react";
import {
  QUESTION_TYPES,
  type PublicConcept,
  type QuestionType,
} from "../../content/question-types.ts";
import { useData } from "../../data/store.ts";
import type { QuestionAttempt } from "../../data/question-schema.ts";
import {
  conceptMatches,
  type ConceptStateFilter,
  type QuestionSource,
} from "../../practice/question-session.ts";
import { misconceptionConcepts } from "../../practice/question-session.ts";
import { InlineText } from "../components/PromptText.tsx";
import { useSrSettings } from "../practice/cards.ts";
import { useConceptCards, useConcepts } from "../questions/concept-cards.ts";
import { conceptQuery } from "../questions/QuestionQuickPicks.tsx";
import { TYPE_LABELS } from "../questions/QuestionView.tsx";

const SHORT: Record<QuestionType, string> = {
  write: "write",
  predict: "predict",
  choice: "choice",
  fill: "fill",
  fix: "fix",
  parsons: "parsons",
  trace: "trace",
  pattern: "pattern",
  complexity: "O()",
};

function ago(t: string | null, now: number): string {
  if (!t) return "never";
  const d = Math.floor((now - Date.parse(t)) / 86_400_000);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
}

function dueText(due: number | null, now: number): string {
  if (due === null) return "–";
  const d = Math.round((due - now) / 86_400_000);
  return d <= 0 ? "now" : d === 1 ? "tomorrow" : `in ${d} days`;
}

export type QuestionStats = {
  answered: number;
  right: number;
  last: QuestionAttempt | null;
};

export function questionStats(
  attempts: readonly QuestionAttempt[],
): Map<string, QuestionStats> {
  const out = new Map<string, QuestionStats>();
  for (const a of attempts) {
    if (a.kind !== "answer") continue;
    const s = out.get(a.questionId) ?? { answered: 0, right: 0, last: null };
    s.answered++;
    if (a.ok) s.right++;
    if (!s.last || a.finishedAt > s.last.finishedAt) s.last = a;
    out.set(a.questionId, s);
  }
  return out;
}

const chip = (on: boolean) =>
  `rounded px-2 py-0.5 text-xs ${on ? "bg-main text-bg" : "bg-sub-alt text-sub hover:text-text"}`;

export function ConceptsView({
  onPractise,
}: {
  onPractise: (query: string) => void;
}) {
  const concepts = useConcepts();
  const cards = useConceptCards();
  const sr = useSrSettings();
  const attempts = useData((s) => s.questionAttempts);
  const [now] = useState(() => Date.now());
  const [src, setSrc] = useState<QuestionSource>({});
  const [open, setOpen] = useState<string | null>(null);
  const all = useMemo(() => cards.all(), [cards]);
  const stats = useMemo(() => questionStats(attempts), [attempts]);
  const misconceptions = useMemo(
    () => misconceptionConcepts(attempts, now),
    [attempts, now],
  );
  const topics = useMemo(
    () => [...new Set(concepts.map((c) => c.topic))].sort(),
    [concepts],
  );
  const tags = useMemo(
    () => [...new Set(concepts.flatMap((c) => c.tags))].sort(),
    [concepts],
  );
  const rows = concepts.filter((c) =>
    conceptMatches(c, all.get(c.id), src, { now, sr, misconceptions }),
  );

  const toggle = <K extends keyof QuestionSource>(key: K, value: string) => {
    const cur = (src[key] as string[] | undefined) ?? [];
    const next = cur.includes(value)
      ? cur.filter((x) => x !== value)
      : [...cur, value];
    setSrc({ ...src, [key]: next.length ? next : undefined });
  };
  const has = (key: keyof QuestionSource, value: string) =>
    ((src[key] as string[] | undefined) ?? []).includes(value);

  if (concepts.length === 0)
    return (
      <p className="py-8 text-center text-sub" data-testid="concepts-empty">
        no concepts yet.
      </p>
    );

  const conceptOpen = open ? concepts.find((c) => c.id === open) : undefined;
  return (
    <div className="space-y-3" data-testid="concepts-view">
      <div
        className="mt-2 flex flex-wrap items-center gap-1.5"
        data-testid="concept-filters"
      >
        <span className="w-12 text-xs text-sub">type</span>
        {QUESTION_TYPES.map((t) => (
          <button
            key={t}
            type="button"
            data-filter-type={t}
            className={chip(has("types", t))}
            onClick={() => toggle("types", t)}
          >
            {SHORT[t]}
          </button>
        ))}
        <span className="ml-3 w-10 text-xs text-sub">state</span>
        {(["new", "learning", "review", "due"] as ConceptStateFilter[]).map(
          (s) => (
            <button
              key={s}
              type="button"
              data-filter-state={s}
              className={chip(has("states", s))}
              onClick={() => toggle("states", s)}
            >
              {s}
            </button>
          ),
        )}
        <span className="ml-3 text-xs text-sub">difficulty</span>
        {(["easy", "medium", "hard"] as const).map((d) => (
          <button
            key={d}
            type="button"
            className={chip(has("difficulty", d))}
            onClick={() => toggle("difficulty", d)}
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          data-filter="misconceptions"
          className={chip(!!src.misconceptions)}
          onClick={() =>
            setSrc({
              ...src,
              misconceptions: src.misconceptions ? undefined : true,
            })
          }
        >
          misconceptions
        </button>
        <select
          className="rounded bg-sub-alt px-2 py-0.5 text-xs text-text"
          data-filter="topic"
          value={src.topics?.[0] ?? ""}
          onChange={(e) =>
            setSrc({
              ...src,
              topics: e.target.value ? [e.target.value] : undefined,
            })
          }
        >
          <option value="">any topic</option>
          {topics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        {tags.length > 0 && (
          <select
            className="rounded bg-sub-alt px-2 py-0.5 text-xs text-text"
            data-filter="tag"
            value={src.tags?.[0] ?? ""}
            onChange={(e) =>
              setSrc({
                ...src,
                tags: e.target.value ? [e.target.value] : undefined,
              })
            }
          >
            <option value="">any tag</option>
            {tags.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        )}
      </div>
      <p className="text-xs text-sub" data-testid="concepts-count">
        {rows.length} of {concepts.length} concepts ·{" "}
        {concepts.reduce((n, c) => n + c.questions.length, 0)} questions
      </p>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 overflow-x-auto">
          <table className="w-full text-sm" data-testid="concepts-table">
            <thead>
              <tr className="border-b border-sub-alt text-left text-xs text-sub">
                <th className="px-2 py-2">concept</th>
                <th className="px-2 py-2">topic</th>
                <th className="px-2 py-2">questions</th>
                <th className="px-2 py-2">state</th>
                <th className="px-2 py-2">due</th>
                <th className="px-2 py-2 text-right">accuracy</th>
                <th className="px-2 py-2">last practised</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const card = all.get(c.id);
                const answered = c.questions.reduce(
                  (n, q) => n + (stats.get(q.id)?.answered ?? 0),
                  0,
                );
                const right = c.questions.reduce(
                  (n, q) => n + (stats.get(q.id)?.right ?? 0),
                  0,
                );
                const byType = QUESTION_TYPES.map(
                  (t) =>
                    [
                      t,
                      c.questions.filter((q) => q.type === t).length,
                    ] as const,
                ).filter(([, k]) => k > 0);
                return (
                  <tr
                    key={c.id}
                    data-concept={c.id}
                    className={`cursor-pointer border-b border-sub-alt/40 hover:bg-sub-alt/40 ${open === c.id ? "bg-sub-alt/60" : ""}`}
                    onClick={() => setOpen(c.id)}
                  >
                    <td className="px-2 py-1.5 text-text">{c.title}</td>
                    <td className="px-2 py-1.5 text-sub">{c.topic}</td>
                    <td
                      className="px-2 py-1.5 font-code text-xs text-sub"
                      data-col="types"
                    >
                      {byType.map(([t, k], i) => (
                        <Fragment key={t}>
                          {i > 0 ? " · " : ""}
                          <span className="whitespace-nowrap">
                            {SHORT[t]} {k}
                          </span>
                        </Fragment>
                      ))}
                    </td>
                    <td className="px-2 py-1.5" data-col="state">
                      {card?.state ?? "new"}
                    </td>
                    <td className="px-2 py-1.5 text-sub" data-col="due">
                      {dueText(card?.due ?? null, now)}
                    </td>
                    <td
                      className="px-2 py-1.5 text-right font-code"
                      data-col="accuracy"
                    >
                      {answered
                        ? `${Math.round((right / answered) * 100)}%`
                        : "–"}
                    </td>
                    <td className="px-2 py-1.5 text-sub" data-col="last">
                      {ago(card?.lastPractisedAt ?? null, now)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {conceptOpen ? (
          <ConceptDrawer
            concept={conceptOpen}
            stats={stats}
            onPractise={onPractise}
            onClose={() => setOpen(null)}
          />
        ) : (
          <p className="hidden text-sm text-sub lg:block">
            click a concept to see its questions.
          </p>
        )}
      </div>
    </div>
  );
}

function ConceptDrawer({
  concept,
  stats,
  onPractise,
  onClose,
}: {
  concept: PublicConcept;
  stats: ReadonlyMap<string, QuestionStats>;
  onPractise: (query: string) => void;
  onClose: () => void;
}) {
  return (
    <aside
      className="space-y-3 self-start rounded bg-sub-alt/40 p-3 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto"
      data-testid="concept-drawer"
      data-concept={concept.id}
    >
      <div className="flex items-start gap-2">
        <h2 className="text-lg text-text">{concept.title}</h2>
        <button
          type="button"
          className="ml-auto text-sub hover:text-text"
          aria-label="close"
          onClick={onClose}
        >
          ×
        </button>
      </div>
      <p className="text-sm text-sub">
        <InlineText text={concept.notes} />
      </p>
      <ul className="space-y-1 text-sm" data-testid="concept-questions">
        {concept.questions.map((q) => {
          const s = stats.get(q.id);
          return (
            <li
              key={q.id}
              className="flex items-baseline gap-2"
              data-question={q.id}
            >
              <span className="w-28 shrink-0 text-xs text-main">
                {TYPE_LABELS[q.type]}
              </span>
              <span
                className="min-w-0 flex-1 truncate text-text"
                title={q.prompt ?? ""}
              >
                {q.prompt ? (
                  <InlineText text={q.prompt.split("\n")[0]!} />
                ) : (
                  q.qid
                )}
              </span>
              <span className="font-code text-xs text-sub" data-col="q-stats">
                {s
                  ? `${s.right}/${s.answered}${s.last ? (s.last.ok ? " ✓" : " ✗") : ""}`
                  : "–"}
              </span>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        data-testid="practise-concept"
        className="rounded bg-main px-3 py-1 text-sm text-bg"
        onClick={() => onPractise(conceptQuery(concept.id))}
      >
        practise this concept
      </button>
    </aside>
  );
}
