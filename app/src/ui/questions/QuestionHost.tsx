/**
 * A question session (S3, S7): one run step holding many questions, like a
 * stream. The items are planned when it mounts (due concepts, concepts being
 * learned, new concepts with the learning flow, then the weakest), then
 * asked one after another; the end shows a summary.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { PracticeSetup } from "../../content/filters.ts";
import type {
  PublicConcept,
  PublicQuestion,
} from "../../content/question-types.ts";
import { useData } from "../../data/store.ts";
import {
  planQuestionSession,
  type SessionItem,
} from "../../practice/question-session.ts";
import { conceptToday } from "../../practice/question-session.ts";
import { CodeBlock, InlineText } from "../components/PromptText.tsx";
import type { AttemptSettings } from "../practice/AttemptView.tsx";
import { useSrSettings } from "../practice/cards.ts";
import {
  useConceptCards,
  useConcepts,
  useQuestionSettings,
} from "./concept-cards.ts";
import {
  QuestionView,
  TYPE_LABELS,
  type QuestionOutcome,
} from "./QuestionView.tsx";

/** The run queue entry of a question session (it isn't a snippet). */
export const QUESTION_ID_PREFIX = "questions:";
export const isQuestionId = (id: string | null) =>
  id !== null && id.startsWith(QUESTION_ID_PREFIX);

type Props = {
  setup: PracticeSetup;
  settings: AttemptSettings;
  sessionId: string;
  recipeRunId?: string;
  /** the session is over (recipes move on) */
  onDone?: (r: { attemptIds: string[]; items: number }) => void;
  onAgain: () => void;
};

/** S3 learning: the concept's notes and one worked example. */
export function workedExample(
  c: PublicConcept,
): { code: string; answer: string | null; q: PublicQuestion } | null {
  const w = c.questions.find((q) => q.type === "write");
  if (w)
    return {
      code: [w.setup, w.answer ?? ""].filter(Boolean).join("\n"),
      answer: null,
      q: w,
    };
  const p = c.questions.find((q) => q.type === "predict");
  if (p)
    return {
      code: [p.setup, p.code ?? ""].filter(Boolean).join("\n"),
      answer: p.answer,
      q: p,
    };
  return null;
}

function Intro({
  concept,
  onStart,
}: {
  concept: PublicConcept;
  onStart: () => void;
}) {
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => btn.current?.focus(), []);
  const ex = workedExample(concept);
  return (
    <div className="space-y-3" data-testid="q-intro" data-concept={concept.id}>
      <p className="text-xs text-sub">
        new concept · <span className="text-main">{concept.title}</span>
      </p>
      <p
        className="text-[15px] leading-6 text-text"
        data-testid="q-intro-notes"
      >
        <InlineText text={concept.notes} />
      </p>
      {ex && (
        <div className="space-y-1">
          <p className="text-xs text-sub">
            worked example{ex.q.prompt ? ":" : ""}
          </p>
          {ex.q.prompt && (
            <p className="text-sm text-sub">
              <InlineText text={ex.q.prompt} />
            </p>
          )}
          <CodeBlock code={ex.code} testId="q-intro-example" />
          {ex.answer !== null && (
            <p className="font-code text-sm text-text">
              → <InlineText text={`\`${ex.answer}\``} />
            </p>
          )}
        </div>
      )}
      <button
        ref={btn}
        type="button"
        data-testid="q-intro-start"
        className="rounded bg-main px-3 py-1 text-sm text-bg hover:opacity-90"
        onClick={onStart}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onStart();
          }
        }}
      >
        got it ↵
      </button>
    </div>
  );
}

export function QuestionHost({
  setup,
  settings,
  sessionId,
  recipeRunId,
  onDone,
  onAgain,
}: Props) {
  const concepts = useConcepts();
  const cards = useConceptCards();
  const qs = useQuestionSettings();
  const sr = useSrSettings();
  const attempts = useData((s) => s.questionAttempts);
  // fixed at mount: answering changes the cards, not the session's plan
  // options and parsons lines are reshuffled every time a question is
  // shown (S3): the seed mixes in the clock, like the plan's
  const [showSeed] = useState(() => setup.seed + Math.floor(Date.now() / 1000));
  const [items] = useState<SessionItem[]>(() => {
    const now = Date.now();
    const all = cards.all();
    const today = conceptToday(all, now, sr, qs.newConceptsPerDay);
    const size =
      setup.session.size.kind === "count" ? setup.session.size.n : 1000;
    return planQuestionSession({
      concepts,
      cards: all,
      src: setup.session.questions ?? {},
      size,
      now,
      sr,
      weights: qs.typeWeights,
      newLeft: today.newLeft,
      seed: setup.seed + Math.floor(now / 1000),
      attempts,
    });
  });
  const [index, setIndex] = useState(0);
  const [outcomes, setOutcomes] = useState<QuestionOutcome[]>([]);
  const byId = useMemo(
    () => new Map(concepts.map((c) => [c.id, c])),
    [concepts],
  );
  const finished = index >= items.length;
  const reported = useRef(false);

  useEffect(() => {
    if (!finished || reported.current) return;
    reported.current = true;
    onDone?.({
      attemptIds: outcomes.flatMap((o) => (o.attemptId ? [o.attemptId] : [])),
      items: items.length,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, at the end
  }, [finished]);

  if (items.length === 0)
    return (
      <p className="text-sub" data-testid="q-empty">
        No questions match this setup right now.{" "}
        <button
          type="button"
          className="text-main hover:underline"
          onClick={onAgain}
        >
          try again
        </button>
      </p>
    );

  if (finished) {
    const asked = outcomes.filter((o) => o.ok !== null);
    const right = asked.filter((o) => o.ok).length;
    return (
      <div className="space-y-3" data-testid="q-summary">
        <p className="text-lg text-text">
          <span className="text-main" data-testid="q-summary-right">
            {right}
          </span>{" "}
          / <span data-testid="q-summary-asked">{asked.length}</span> right on
          the first try
        </p>
        <ul className="space-y-1 text-sm">
          {outcomes.map((o, i) => {
            const c = byId.get(o.conceptId);
            return (
              <li
                key={i}
                className="flex items-baseline gap-2"
                data-testid="q-summary-row"
              >
                <span
                  className={
                    o.ok
                      ? "text-main"
                      : o.ok === false
                        ? "text-error"
                        : "text-sub"
                  }
                >
                  {o.ok ? "✓" : o.ok === false ? "✗" : "–"}
                </span>
                <span className="text-text">{c?.title ?? o.conceptId}</span>
                <span className="text-xs text-sub">{TYPE_LABELS[o.type]}</span>
                {o.hints > 0 && (
                  <span className="text-xs text-sub">· {o.hints} hint(s)</span>
                )}
                {o.revealed && (
                  <span className="text-xs text-sub">· revealed</span>
                )}
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          data-testid="q-again"
          className="rounded bg-main px-3 py-1 text-sm text-bg hover:opacity-90"
          onClick={onAgain}
        >
          another session
        </button>
      </div>
    );
  }

  const item = items[index]!;
  const concept = byId.get(item.conceptId);
  const advance = () => setIndex((i) => i + 1);
  const progress = (
    <p className="mb-2 text-xs text-sub" data-testid="q-progress">
      {index + 1} / {items.length}
    </p>
  );
  if (!concept) {
    queueMicrotask(advance);
    return null;
  }
  if (item.kind === "intro")
    return (
      <div>
        {progress}
        <Intro key={index} concept={concept} onStart={advance} />
      </div>
    );
  const question = concept.questions.find((q) => q.id === item.questionId);
  if (!question) {
    queueMicrotask(advance);
    return null;
  }
  return (
    <div>
      {progress}
      <QuestionView
        key={`${index}|${question.id}`}
        concept={concept}
        question={question}
        phase={item.phase}
        seed={showSeed + index}
        settings={settings}
        sessionId={sessionId}
        {...(recipeRunId ? { recipeRunId } : {})}
        autoAdvance={qs.autoAdvance}
        nextLabel={index + 1 >= items.length ? "finish" : "next"}
        onNext={(o) => {
          setOutcomes((xs) => [...xs, o]);
          advance();
        }}
      />
    </div>
  );
}
