/**
 * Running a recipe (docs/PLAN_PHASE2.md P2-6): the recipe run lives in its
 * own small store and in user.json (`settings.lastRecipe`), so a reload or a
 * later visit resumes it; each step starts an ordinary practice run.
 */
import { create } from "zustand";
import { updateUser, useData } from "../../data/store.ts";
import type { Preset } from "../../presets/presets.ts";
import {
  beginStep,
  endStep,
  recipeRunSchema,
  startRecipe,
  type RecipeData,
  type RecipeRun,
  type StepResult,
  RECIPE_REDIRECTS,
} from "../../practice/recipes.ts";

export const LAST_RECIPE_KEY = "lastRecipe";

export const useRecipe = create<{ run: RecipeRun | null }>(() => ({
  run: null,
}));

function save(run: RecipeRun | null): void {
  useRecipe.setState({ run });
  updateUser((u) => ({
    ...u,
    settings: { ...u.settings, [LAST_RECIPE_KEY]: run },
  }));
}

/** The recipe left unfinished last time (null if none or unreadable). */
export function savedRecipe(): RecipeRun | null {
  const raw = useData.getState().user.settings[LAST_RECIPE_KEY];
  const p = recipeRunSchema.safeParse(raw);
  if (!p.success || p.data.phase === "done") return null;
  // a run of a retired recipe (Syntax drills) is not resumed: its id now
  // starts Concept review, from the Today panel or the palette (S7)
  if (RECIPE_REDIRECTS[p.data.recipeId]) return null;
  return p.data as RecipeRun;
}

export function beginRecipe(
  preset: Preset<RecipeData>,
  pinned: string | null,
): RecipeRun {
  const run = startRecipe(preset, crypto.randomUUID(), Date.now(), pinned);
  save(run);
  return run;
}

export function resumeRecipe(run: RecipeRun): void {
  useRecipe.setState({ run });
}

/** Deep dive: the problem every step works on, chosen at the first step. */
export function recipePin(pinned: string): void {
  const run = useRecipe.getState().run;
  if (!run || run.pinned !== null) return;
  save({ ...run, pinned });
}

export function recipeStepStarted(
  query: string,
  stepRunId: string | null,
): void {
  const run = useRecipe.getState().run;
  if (!run) return;
  save(beginStep(run, query, stepRunId));
}

export function recipeStepRunId(stepRunId: string): void {
  const run = useRecipe.getState().run;
  if (!run || run.phase !== "running" || run.stepRunId === stepRunId) return;
  save({ ...run, stepRunId });
}

/** The step's session is gone (resumed later): run the step again, keeping a timed step's used time. */
export function recipeStepRestart(): void {
  const run = useRecipe.getState().run;
  if (!run || run.phase !== "running") return;
  save({ ...run, stepRunId: null });
}

/**
 * Another session started while a step ran: the recipe steps aside (back to
 * this step's interstitial, kept in user.json) and the Today panel offers to
 * resume it.
 */
export function recipeSetAside(): void {
  const run = useRecipe.getState().run;
  if (!run) return;
  const kept: RecipeRun =
    run.phase === "running"
      ? { ...run, phase: "next", query: null, stepRunId: null, streamUsedMs: 0 }
      : run;
  useRecipe.setState({ run: null });
  updateUser((u) => ({
    ...u,
    settings: { ...u.settings, [LAST_RECIPE_KEY]: kept },
  }));
}

/** @param atIndex when given, only that step ends (an effect run twice must not skip two) */
export function recipeStepEnded(result: StepResult, atIndex?: number): void {
  const run = useRecipe.getState().run;
  if (!run || run.phase === "done") return;
  if (atIndex !== undefined && run.index !== atIndex) return;
  save(endStep(run, result, Date.now()));
}

/** A timed stream step: how much of its time was used (kept for a resume). */
export function recipeStreamUsed(ms: number): void {
  const run = useRecipe.getState().run;
  if (!run || run.phase !== "running") return;
  if (Math.abs(run.streamUsedMs - ms) < 500) return;
  save({ ...run, streamUsedMs: ms });
}

/** Leave the recipe (its summary is gone; attempts stay in history). */
export function endRecipe(): void {
  save(null);
}
