/**
 * The drill quick picks (Phase 2.5, D4.1): Syntax drills (the recipe), a
 * drill set, mixed review, predict the output, fix the bug, re-solve from
 * blank and a drill sprint.
 */
import { useCallback } from "react";
import { SYNTAX_DRILLS_RECIPE } from "../../practice/recipes.ts";
import { beginRecipe } from "./recipe-actions.ts";
import { useCards } from "./cards.ts";
import {
  DRILL_PICKS,
  DRILL_QUERIES,
  drillSetQuery,
  mixedReviewQuery,
} from "./drill-actions.ts";
import { useDrillProgress } from "./drill-progress.ts";
import { requestStart } from "./run-actions.ts";

const chip =
  "rounded bg-sub-alt px-2 py-1 text-xs text-text hover:bg-main hover:text-bg disabled:opacity-40";

/** Runs one drill quick pick; false when there is nothing to practise. */
export function useDrillPick(): (id: string, setId?: string) => boolean {
  const progress = useDrillProgress();
  const cards = useCards();
  return useCallback(
    (id: string, setId?: string): boolean => {
      switch (id) {
        case "syntax-drills":
          beginRecipe(SYNTAX_DRILLS_RECIPE, null);
          return true;
        case "drill-set": {
          const set = progress.sets.find((s) => s.id === setId);
          if (!set) return false;
          requestStart(drillSetQuery(set));
          return true;
        }
        case "mixed-drill-review": {
          const q = mixedReviewQuery(
            progress.sets,
            progress.items,
            cards.card,
            Date.now(),
            Math.floor(Math.random() * 1e6),
          );
          if (!q) return false;
          requestStart(q);
          return true;
        }
        case "predict":
        case "fix":
        case "resolve":
          requestStart(DRILL_QUERIES[id]);
          return true;
        case "drill-sprint":
          requestStart(DRILL_QUERIES.sprint);
          return true;
      }
      return false;
    },
    [progress, cards],
  );
}

export function DrillQuickPicks({ onDone }: { onDone?: () => void }) {
  const progress = useDrillProgress();
  const run = useDrillPick();
  if (progress.sets.length === 0) return null;
  return (
    <div
      className="flex flex-wrap items-center gap-1.5"
      data-testid="drill-picks"
    >
      <span className="text-xs text-sub">drills</span>
      {DRILL_PICKS.map((p) => (
        <button
          key={p.id}
          type="button"
          data-quick={p.id}
          title={p.title}
          className={chip}
          onClick={() => {
            if (run(p.id)) onDone?.();
          }}
        >
          {p.label}
        </button>
      ))}
      <select
        className="rounded bg-sub-alt px-2 py-1 text-xs text-text"
        data-quick="drill-set"
        value=""
        title="all of one drill set, in order"
        onChange={(e) => {
          if (e.target.value && run("drill-set", e.target.value)) onDone?.();
        }}
      >
        <option value="">Drill set…</option>
        {progress.sets.map((s) => (
          <option key={s.id} value={s.id}>
            {s.title}
          </option>
        ))}
      </select>
    </div>
  );
}
