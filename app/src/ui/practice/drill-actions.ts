/**
 * Phase 2.5 quick picks (D4.1), shared by the setup drawer, the palette and
 * the Today panel. They are actions (queries worked out from your history)
 * rather than practice presets: Phase 2's list of built-in presets is pinned.
 */
import { prng } from "../../engine/fade.ts";
import type { DrillSet, ItemProgress } from "../../practice/drills.ts";
import { setProgress } from "../../practice/drills.ts";
import type { DerivedCard } from "../../practice/srs.ts";

/** Fixed drill setups (fade "auto" = recall-first fade 3 for drills). */
export const DRILL_QUERIES = {
  predict: "kind=drill&dtype=predict&sort=weighted-random&size=10",
  fix: "kind=drill&dtype=fix&sort=weighted-random&size=10",
  resolve: "dtype=resolve&sort=due&size=3&fade=3",
  sprint: "kind=drill&pmode=sprint&stream=20&sort=random",
} as const;

export type DrillPick = {
  id: string;
  label: string;
  title: string;
};

export const DRILL_PICKS: readonly DrillPick[] = [
  {
    id: "syntax-drills",
    label: "Syntax drills",
    title:
      "the Syntax drills recipe: missed drills, due drills, new drills, then 1-2 easy problems",
  },
  {
    id: "mixed-drill-review",
    label: "Mixed drill review",
    title: "random due or solid drills from the sets you've finished",
  },
  {
    id: "predict",
    label: "Predict the output",
    title: "drills that show code; type what it evaluates to",
  },
  { id: "fix", label: "Fix the bug", title: "drills with buggy code to fix" },
  {
    id: "resolve",
    label: "Re-solve from blank",
    title: "solve a problem again from a blank editor, in a named style",
  },
  {
    id: "drill-sprint",
    label: "Drill sprint",
    title: "drills back to back: prompt shown, answer hidden, auto-advance",
  },
];

/** All of a set's items, in order. */
export function drillSetQuery(set: DrillSet): string {
  return new URLSearchParams({
    ids: set.items.join(","),
    size: "all",
    sort: "curriculum",
  }).toString();
}

/**
 * Random due drills, or solid items of finished sets (the sheet's "every few
 * days do a mixed review of old sets"); null when there are none yet.
 */
export function mixedReviewQuery(
  sets: readonly DrillSet[],
  items: ReadonlyMap<string, ItemProgress>,
  card: (id: string) => DerivedCard | null,
  now: number,
  seed: number,
  n = 15,
): string | null {
  const pool = new Set<string>();
  for (const set of sets) {
    const done = setProgress(set, items, card, now).done;
    for (const id of set.items) {
      const c = card(id);
      const due = c?.state === "review" && c.due !== null && c.due <= now;
      if (due || (done && items.get(id)?.solid)) pool.add(id);
    }
  }
  if (pool.size === 0) return null;
  const ids = [...pool];
  const rand = prng(seed);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  }
  return new URLSearchParams({
    ids: ids.slice(0, n).join(","),
    size: "all",
    sort: "random",
    seed: String(seed),
  }).toString();
}
