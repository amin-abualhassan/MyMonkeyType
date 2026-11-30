/**
 * A recipe between its steps (docs/PLAN_PHASE2.md P2-6): the interstitial
 * naming the next step and its size (Enter starts it, Alt+N skips it), and
 * the summary at the end. While a step runs, the practice page shows it as
 * any session.
 */
import { useEffect, useEffectEvent } from "react";
import type { PracticeSetup } from "../../content/filters.ts";
import { useContent } from "../../content/store.ts";
import { useData } from "../../data/store.ts";
import {
  averageAttemptMs,
  estimateStepMs,
  pickOne,
  recipeSummary,
  resolveStep,
  stepLabel,
  type RecipeRun,
  type StepContext,
} from "../../practice/recipes.ts";
import { fmt } from "../../practice/record.ts";
import { today } from "../../practice/srs.ts";
import {
  conceptToday,
  planQuestionSession,
} from "../../practice/question-session.ts";
import type { QuestionStepContext } from "../../practice/recipes.ts";
import {
  useConceptCards,
  useConcepts,
  useQuestionSettings,
} from "../questions/concept-cards.ts";
import { findPreset, type PracticeData } from "../../presets/presets.ts";
import { useDecks, usePresetStore } from "../app-state.ts";
import { useCards, useSrSettings } from "./cards.ts";
import {
  recipePin,
  recipeStepEnded,
  recipeStepStarted,
} from "./recipe-actions.ts";
import { requestStart } from "./run-actions.ts";
import { useFilterEnv } from "./selection.ts";

/** Builds the step context from live data (reads the clock: call from events). */
/** Question track (S7): what questions steps read (the concept cards). */
export function useQuestionStepContext(): (now: number) => QuestionStepContext {
  const concepts = useConcepts();
  const cards = useConceptCards();
  const qs = useQuestionSettings();
  const sr = useSrSettings();
  const attempts = useData((s) => s.questionAttempts);
  return (now) => {
    const all = cards.all();
    const t = conceptToday(all, now, sr, qs.newConceptsPerDay);
    return {
      plan: (src, size) =>
        planQuestionSession({
          concepts,
          cards: all,
          src,
          size,
          now,
          sr,
          weights: qs.typeWeights,
          newLeft: t.newLeft,
          seed: 1,
          attempts,
        }),
      due: t.due.length,
      newLeft: Math.min(t.newLeft, t.newAvailable),
    };
  };
}

export function useStepContext(): (
  pinned: string | null,
  seed: number,
) => StepContext {
  const snippets = useContent((s) => s.snippets);
  const env = useFilterEnv();
  const cards = useCards();
  const sr = useSrSettings();
  const history = useData((s) => s.attempts);
  const store = usePresetStore();
  const decks = useDecks();
  const hidden = useData((s) => s.user.hidden);
  const hiddenSet = new Set(hidden);
  const questions = useQuestionStepContext();
  return (pinned, seed) => {
    const now = Date.now();
    // hidden snippets stay out of recipes and the Today counts
    const all = new Map([...cards.all()].filter(([id]) => !hiddenSet.has(id)));
    return {
      snippets,
      env,
      cards: all,
      today: today(all, now, sr),
      sr,
      history,
      preset: (id) =>
        (
          findPreset(store, "practice", id, decks)?.data as
            PracticeData | undefined
        )?.setup as PracticeSetup | undefined,
      now,
      pinned,
      seed,
      questions: questions(now),
    };
  };
}

const minutes = (ms: number) =>
  ms < 60_000
    ? `${Math.max(1, Math.round(ms / 1000))} s`
    : `${Math.round(ms / 60_000)} min`;

export function RecipeHost({
  run,
  onClose,
}: {
  run: RecipeRun;
  /** the summary's "done": back to ordinary practice */
  onClose: () => void;
}) {
  const context = useStepContext();
  const history = useData((s) => s.attempts);
  const questionAttempts = useData((s) => s.questionAttempts);
  const step = run.data.steps[run.index];
  // P2-6 skip if empty: a step with nothing to practise is passed over
  // without stopping; with "skip if empty" off it waits, saying so
  const empty =
    run.phase === "next" && step
      ? resolveStep(step, context(run.pinned, 1)).empty
      : false;
  const autoSkip = empty && step?.skipIfEmpty === true;
  useEffect(() => {
    if (autoSkip) recipeStepEnded({ skipped: true, attemptIds: [] }, run.index);
  }, [autoSkip, run.index]);

  const start = () => {
    if (!step) return;
    const seed = Date.now() % 100_000;
    let pinned = run.pinned;
    if (run.data.pinOne && pinned === null) {
      // Deep dive: one problem for every step, chosen now
      pinned = pickOne(run.data, context(null, seed));
      if (pinned) recipePin(pinned);
    }
    const ctx = context(pinned, seed);
    const r = resolveStep(step, ctx);
    if (r.empty) {
      // nothing to practise in this step (no due cards, no new ones…)
      if (step.skipIfEmpty) recipeStepEnded({ skipped: true, attemptIds: [] });
      return;
    }
    recipeStepStarted(r.query, null);
    requestStart(r.query);
  };
  const skip = () =>
    recipeStepEnded({ skipped: true, attemptIds: [] }, run.index);

  // Enter continues, Alt+N skips (only while the interstitial is up)
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (run.phase !== "next") return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "Enter" && !e.altKey && !e.ctrlKey) {
      e.preventDefault();
      e.stopPropagation();
      start();
    } else if (e.altKey && (e.key === "n" || e.key === "N")) {
      e.preventDefault();
      e.stopPropagation();
      skip();
    }
  });
  useEffect(() => {
    const h = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", h, true);
    return () => window.removeEventListener("keydown", h, true);
  }, []);

  if (run.phase === "done") {
    const sum = recipeSummary(run, history, questionAttempts);
    return (
      <section data-testid="recipe-summary" className="space-y-5">
        <h1 className="text-2xl text-text">{run.name}: done</h1>
        <div className="flex flex-wrap gap-10 font-code">
          <div>
            <div className="text-sm text-sub">attempts</div>
            <div className="text-5xl text-main" data-testid="recipe-attempts">
              {sum.attempts}
            </div>
          </div>
          <div>
            <div className="text-sm text-sub">time</div>
            <div className="text-5xl text-main" data-testid="recipe-time">
              {fmt.time(sum.activeMs)}
            </div>
          </div>
        </div>
        <table className="w-full text-sm" data-testid="recipe-steps">
          <tbody>
            {sum.steps.map((s, i) => (
              <tr key={i} data-step={i} className="text-text">
                <td className="py-1 pr-3 text-sub">{i + 1}.</td>
                <td className="py-1 pr-3">{s.label}</td>
                <td className="py-1 pr-3 font-code text-xs text-sub">
                  {s.skipped
                    ? "skipped"
                    : s.kind === "questions"
                      ? `${s.attempts} question${s.attempts === 1 ? "" : "s"} · ${s.right} right first time`
                      : s.kind === "solve"
                        ? `${s.attempts} solution${s.attempts === 1 ? "" : "s"} · ${s.right} passed`
                        : `${s.attempts} attempt${s.attempts === 1 ? "" : "s"} · ${fmt.cpm(s.cpm)} cpm · ${
                            s.accuracy === null ? "–" : fmt.pct(s.accuracy)
                          }`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button
          type="button"
          className="rounded bg-main px-4 py-1.5 text-sm text-bg"
          data-testid="recipe-close"
          onClick={onClose}
          autoFocus
        >
          done
        </button>
      </section>
    );
  }

  if (!step) return null;
  const stepCtx = context(run.pinned, 1);
  const est = estimateStepMs(
    step,
    stepCtx,
    averageAttemptMs(history, stepCtx.snippets),
  );
  const next = run.data.steps[run.index + 1];
  return (
    <section
      data-testid="recipe-interstitial"
      className="mmt-fade-in mx-auto max-w-xl space-y-4 py-10 text-center"
    >
      <p className="text-sm text-sub">
        {run.name} · step {run.index + 1} of {run.data.steps.length}
      </p>
      <h1 className="text-3xl text-text" data-testid="recipe-step-label">
        {stepLabel(step)}
      </h1>
      {empty ? (
        <p className="text-sm text-error" data-testid="recipe-empty">
          nothing to practise in this step right now: skip it, or end the recipe
        </p>
      ) : (
        <p className="text-sm text-sub">about {minutes(est)}</p>
      )}
      <div className="flex justify-center gap-2">
        <button
          type="button"
          className="rounded bg-main px-4 py-1.5 text-sm text-bg"
          data-testid="recipe-continue"
          onClick={start}
          disabled={empty}
          autoFocus
        >
          start (enter)
        </button>
        <button
          type="button"
          className="rounded px-3 py-1.5 text-sm text-sub hover:bg-sub-alt hover:text-text"
          data-testid="recipe-skip"
          onClick={skip}
        >
          skip step (alt+n)
        </button>
        <button
          type="button"
          className="rounded px-3 py-1.5 text-sm text-sub hover:bg-sub-alt hover:text-text"
          data-testid="recipe-end"
          onClick={onClose}
        >
          end recipe
        </button>
      </div>
      {next && (
        <p className="text-xs text-sub" data-testid="recipe-after">
          then: {stepLabel(next)}
        </p>
      )}
    </section>
  );
}
