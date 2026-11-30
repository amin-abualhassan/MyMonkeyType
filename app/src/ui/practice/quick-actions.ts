/**
 * The Phase 2 quick picks that are actions rather than setups (P2-7): the
 * default recipe (Daily unless you changed it) and the worst lines of the
 * snippet you practised last. Used by the setup drawer, the Today panel and
 * the palette.
 */
import type { IndexedSnippet } from "../../content/types.ts";
import type { AttemptRecord } from "../../data/schema.ts";
import { RECIPE_REDIRECTS, type RecipeData } from "../../practice/recipes.ts";
import { worstLines } from "../../practice/worst-lines.ts";
import {
  defaultPresetId,
  findPreset,
  type Preset,
  type PresetStore,
} from "../../presets/presets.ts";
import { chunkQuery } from "./run-actions.ts";

/** The recipe "start today" runs. */
export function defaultRecipe(
  store: PresetStore,
  fileRecipes: readonly Preset<RecipeData>[],
): Preset<RecipeData> {
  const saved = defaultPresetId(store, "recipe");
  const id = saved ? (RECIPE_REDIRECTS[saved] ?? saved) : saved;
  return (findPreset(store, "recipe", id, fileRecipes) ??
    findPreset(store, "recipe", "daily"))! as Preset<RecipeData>;
}

/**
 * A chunk of the worst lines of the snippet you struggled with most
 * recently (else the one you practised last); null without history.
 */
export function latestWorstLinesQuery(
  snippets: readonly IndexedSnippet[],
  history: readonly AttemptRecord[],
  now: number = Date.now(),
): string | null {
  const known = new Map(snippets.map((s) => [s.id, s]));
  const mine = history.filter((a) => known.has(a.snippetId));
  const last =
    [...mine].reverse().find((a) => a.accuracy < 1) ?? mine.at(-1) ?? null;
  if (!last) return null;
  const s = known.get(last.snippetId)!;
  const w = worstLines(
    s,
    mine.filter((a) => a.snippetId === s.id),
    { now },
  );
  return chunkQuery(s.id, w.first, w.last);
}
