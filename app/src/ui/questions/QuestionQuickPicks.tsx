/**
 * Question track quick picks (S7), shared by the setup drawer, the palette
 * and the Today panel: Concept review (the recipe), questions by topic, one
 * pick per question type, Misconceptions and Solve from blank. Actions, like
 * the drill picks, rather than practice presets.
 */
import { useMemo } from "react";
import type { QuestionType } from "../../content/question-types.ts";
import { CONCEPT_REVIEW_RECIPE } from "../../practice/recipes.ts";
import { beginRecipe } from "../practice/recipe-actions.ts";
import { requestStart } from "../practice/run-actions.ts";
import { useConcepts } from "./concept-cards.ts";

export type QuestionPick = {
  id: string;
  label: string;
  title: string;
  query?: string;
};

const typePick = (
  t: QuestionType,
  label: string,
  title: string,
): QuestionPick => ({
  id: `qtype-${t}`,
  label,
  title,
  query: `pmode=questions&qtype=${t}&size=10`,
});

export const QUESTION_PICKS: readonly QuestionPick[] = [
  {
    id: "concept-review",
    label: "Concept review",
    title:
      "the Concept review recipe: due concepts, new concepts, one easy problem solved from blank",
  },
  typePick("predict", "Predict the output", "code to read: what does it give?"),
  typePick("fix", "Fix the bug", "buggy code and its symptom: fix it"),
  typePick(
    "parsons",
    "Order the lines",
    "a solution's lines shuffled: put them in order",
  ),
  typePick("trace", "Trace it", "a variable's value at a marked line"),
  typePick(
    "pattern",
    "Name the pattern",
    "a problem in words: which pattern solves it?",
  ),
  typePick("complexity", "Complexity", "time and space of code or an approach"),
  {
    id: "misconceptions",
    label: "Misconceptions",
    title: "concepts where you picked a wrong option in the last 2 weeks",
    query: "pmode=questions&qmis=1&size=10",
  },
  {
    id: "solve",
    label: "Solve from blank",
    title: "a problem from a blank body, graded by its tests",
    query: "pmode=solve&kind=problem&sort=due&size=3",
  },
];

export const topicQuery = (topic: string) =>
  `pmode=questions&qtopic=${encodeURIComponent(topic)}&size=10`;
export const conceptQuery = (id: string) =>
  `pmode=questions&qconcept=${encodeURIComponent(id)}&size=1`;

/** Runs one pick (`topic` for "by topic"). */
export function runQuestionPick(id: string, topic?: string): boolean {
  if (id === "concept-review") {
    beginRecipe(CONCEPT_REVIEW_RECIPE, null);
    return true;
  }
  if (id === "topic") {
    if (!topic) return false;
    requestStart(topicQuery(topic));
    return true;
  }
  const p = QUESTION_PICKS.find((x) => x.id === id);
  if (!p?.query) return false;
  requestStart(p.query);
  return true;
}

/** Topics that have concepts, in vocabulary order of first appearance. */
export function useQuestionTopics(): string[] {
  const concepts = useConcepts();
  return useMemo(
    () => [...new Set(concepts.map((c) => c.topic))].sort(),
    [concepts],
  );
}

const chip =
  "rounded bg-sub-alt px-2 py-1 text-xs text-text hover:bg-main hover:text-bg disabled:opacity-40";

export function QuestionQuickPicks({ onDone }: { onDone?: () => void }) {
  const topics = useQuestionTopics();
  if (topics.length === 0) return null;
  return (
    <div
      className="flex flex-wrap items-center gap-1.5"
      data-testid="question-picks"
    >
      <span className="text-xs text-sub">questions</span>
      {QUESTION_PICKS.map((p) => (
        <button
          key={p.id}
          type="button"
          data-quick={p.id}
          title={p.title}
          className={chip}
          onClick={() => {
            if (runQuestionPick(p.id)) onDone?.();
          }}
        >
          {p.label}
        </button>
      ))}
      <select
        className="rounded bg-sub-alt px-2 py-1 text-xs text-text"
        data-quick="topic"
        value=""
        title="questions on one topic"
        onChange={(e) => {
          if (e.target.value && runQuestionPick("topic", e.target.value))
            onDone?.();
        }}
      >
        <option value="">Questions by topic…</option>
        {topics.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
    </div>
  );
}
