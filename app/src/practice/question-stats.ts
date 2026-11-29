/**
 * Stats → Questions (question track S7), pure: accuracy and time to answer
 * by type and by topic (first submissions), and the top misconceptions (the
 * wrong options picked most, with their why).
 */
import type {
  ChoiceOption,
  PatternOption,
  PublicConcept,
  QuestionType,
} from "../content/question-types.ts";
import type { QuestionAttempt } from "../data/question-schema.ts";

export type Bucket = {
  key: string;
  answered: number;
  right: number;
  medianMs: number | null;
};

function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

function buckets(
  attempts: readonly QuestionAttempt[],
  keyOf: (a: QuestionAttempt) => string | null,
): Bucket[] {
  const by = new Map<string, { right: number; times: number[] }>();
  for (const a of attempts) {
    const k = keyOf(a);
    if (k === null) continue;
    const b = by.get(k) ?? { right: 0, times: [] };
    if (a.ok) b.right++;
    b.times.push(a.submitMs);
    by.set(k, b);
  }
  return [...by]
    .map(([key, b]) => ({
      key,
      answered: b.times.length,
      right: b.right,
      medianMs: median(b.times),
    }))
    .sort((x, y) => y.answered - x.answered || x.key.localeCompare(y.key));
}

export type Misconception = {
  questionId: string;
  conceptId: string;
  option: number;
  count: number;
  /** the option as shown (code or text, or the pattern) */
  label: string;
  why: string | null;
  conceptTitle: string;
};

export function questionStatsOverview(
  attempts: readonly QuestionAttempt[],
  concepts: readonly PublicConcept[],
  limit = 10,
) {
  const answers = attempts.filter((a) => a.kind === "answer");
  const topicOf = new Map(concepts.map((c) => [c.id, c.topic]));
  const byQuestion = new Map(
    concepts.flatMap((c) => c.questions.map((q) => [q.id, { q, c }] as const)),
  );
  const counts = new Map<string, Misconception>();
  for (const a of answers) {
    const hit = byQuestion.get(a.questionId);
    if (
      !hit ||
      !a.wrongOptions?.length ||
      (a.type !== "choice" && a.type !== "pattern")
    )
      continue;
    for (const o of a.wrongOptions) {
      const opt = (hit.q.options ?? [])[o] as
        ChoiceOption | PatternOption | undefined;
      if (!opt) continue;
      const key = `${a.questionId}#${o}`;
      const m = counts.get(key) ?? {
        questionId: a.questionId,
        conceptId: a.conceptId,
        option: o,
        count: 0,
        label:
          "pattern" in opt
            ? opt.pattern.replace(/-/g, " ")
            : (opt.code ?? opt.text ?? ""),
        why: opt.why,
        conceptTitle: hit.c.title,
      };
      m.count++;
      counts.set(key, m);
    }
  }
  return {
    answered: answers.length,
    right: answers.filter((a) => a.ok).length,
    byType: buckets(answers, (a) => a.type),
    byTopic: buckets(answers, (a) => topicOf.get(a.conceptId) ?? null),
    misconceptions: [...counts.values()]
      .sort(
        (a, b) => b.count - a.count || a.questionId.localeCompare(b.questionId),
      )
      .slice(0, limit),
  };
}

export type QuestionOverview = ReturnType<typeof questionStatsOverview>;
export const typeOrder = (t: string) =>
  (
    [
      "write",
      "fill",
      "fix",
      "parsons",
      "predict",
      "trace",
      "choice",
      "pattern",
      "complexity",
    ] as QuestionType[]
  ).indexOf(t as QuestionType);
