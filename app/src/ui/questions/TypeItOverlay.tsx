/**
 * "Type it" (S2.3): the typing engine on the standard answer of a code
 * question, for muscle memory. Recorded as practice (kind "typed"), never
 * as a review. Your saved versions of the question are accepted too.
 */
import { useMemo } from "react";
import {
  templateParts,
  type PublicConcept,
  type PublicQuestion,
} from "../../content/question-types.ts";
import { addQuestionAttempt, useData } from "../../data/store.ts";
import type { AttemptResult, SessionConfig } from "../../editor/session.ts";
import { useDrillOptions, usePracticeOptions } from "../practice/selection.ts";
import type { AttemptSettings } from "../practice/AttemptView.tsx";
import { TypingView } from "../practice/TypingView.tsx";

function hashText(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}

/** The code a question's "Type it" types. */
export function typedTarget(q: PublicQuestion): string {
  if (q.type === "fill") {
    const { texts, fillers } = templateParts(q.template ?? "");
    return texts
      .map((t, i) => t + (fillers[i] ?? ""))
      .join("")
      .replace(/\s+$/, "");
  }
  return (q.answer ?? "").replace(/\s+$/, "");
}

export function TypeItOverlay({
  concept,
  question: q,
  settings,
  sessionId,
  onClose,
}: {
  concept: PublicConcept;
  question: PublicQuestion;
  settings: AttemptSettings;
  sessionId: string | null;
  onClose: () => void;
}) {
  const options = usePracticeOptions();
  const drillOpts = useDrillOptions();
  const mine = useData((s) => s.user.myVersions);
  const target = typedTarget(q);
  const [startedAt] = useMemo(() => [new Date().toISOString()], []);
  const config = useMemo<SessionConfig>(() => {
    const alts = (mine ?? [])
      .filter((m) => m.questionId === q.id && m.code !== target)
      .map((m) => m.code);
    return {
      snippet: {
        id: q.id,
        prefill: q.setup,
        target,
        hash: hashText(q.setup + "\0" + target),
      },
      behavior: {
        ...settings.behavior,
        suggestions: false,
        mistakeMode: "strict",
      },
      editorPresetId: settings.editorPresetId,
      appearance: settings.appearance,
      usePrefill: true,
      fadeLevel: 0,
      fadeSeed: 1,
      showShape: false,
      idleMs: options.idleSec * 1000,
      hesitationMs: options.hesitationSec * 1000,
      ...(alts.length ? { alternatives: alts.slice(0, 4) } : {}),
      quoteSwap: drillOpts.eitherQuotes,
    };
  }, [q, target, settings, options, drillOpts.eitherQuotes, mine]);

  const done = (r: AttemptResult) => {
    void addQuestionAttempt({
      v: 1,
      track: "question",
      id: crypto.randomUUID(),
      kind: "typed",
      conceptId: concept.id,
      questionId: q.id,
      type: q.type,
      startedAt,
      finishedAt: new Date().toISOString(),
      firstInputMs: null,
      submitMs: Math.round(r.metrics.activeMs),
      answer: null,
      ok: r.completed,
      verdict: r.completed ? "typed" : "typed-incomplete",
      reason: "typed for practice",
      hints: r.metrics.hints.length,
      revealed: false,
      matchedStandard: null,
      phase: "practice",
      sessionId,
      typed: {
        completed: r.completed,
        accuracy: r.metrics.accuracy,
        cpm: r.metrics.cpm,
        activeMs: Math.round(r.metrics.activeMs),
      },
    });
    onClose();
  };

  const lines =
    (q.setup ? q.setup.split("\n").length : 0) + target.split("\n").length;
  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center bg-bg/80 pt-[10vh]"
      data-testid="q-typeit"
      onKeyDownCapture={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="w-full max-w-4xl rounded bg-bg p-4 shadow-xl ring-1 ring-sub-alt">
        <p className="mb-2 text-xs text-sub">
          type it (practice, not a review) · Esc closes
        </p>
        <TypingView
          config={config}
          attemptKey={`typeit|${q.id}`}
          heightPx={
            Math.min(20, lines + 2) * settings.appearance.lineHeight + 24
          }
          onComplete={done}
        />
      </div>
    </div>
  );
}
