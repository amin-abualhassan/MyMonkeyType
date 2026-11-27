/**
 * "Today" on the home page (docs/PLAN_PHASE2.md P2-5.4): due reviews,
 * learning items with an auto-fade step waiting, new cards left today and the
 * estimated time, with one "Start today" button that runs the Daily recipe.
 * When everything is done: "All caught up", the next due time, and a few
 * optional extras. Collapsible; the state is remembered.
 */
import { useMemo } from "react";
import { updateUser, useData } from "../../data/store.ts";
import { averageAttemptMs, estimateMs } from "../../practice/recipes.ts";
import { today } from "../../practice/srs.ts";
import { worstLines } from "../../practice/worst-lines.ts";
import {
  defaultPresetId,
  findPreset,
  type Preset,
} from "../../presets/presets.ts";
import type { RecipeData } from "../../practice/recipes.ts";
import { useContent } from "../../content/store.ts";
import { usePresetStore } from "../app-state.ts";
import { useCards, useSrSettings } from "./cards.ts";
import {
  beginRecipe,
  LAST_RECIPE_KEY,
  resumeRecipe,
  savedRecipe,
} from "./recipe-actions.ts";
import { useStepContext } from "./RecipeHost.tsx";
import { chunkQuery, requestStart } from "./run-actions.ts";

export const TODAY_COLLAPSED_KEY = "todayCollapsed";

const span = (ms: number) =>
  ms < 60_000 ? "under a minute" : `about ${Math.round(ms / 60_000)} min`;

function when(ms: number, now: number): string {
  const d = new Date(ms);
  const sameDay = new Date(now).toDateString() === d.toDateString();
  const time = d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  if (sameDay) return `today at ${time}`;
  return d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function TodayPanel() {
  const collapsed = useData(
    (s) => s.user.settings[TODAY_COLLAPSED_KEY] === true,
  );
  const cards = useCards();
  const sr = useSrSettings();
  const history = useData((s) => s.attempts);
  const snippets = useContent((s) => s.snippets);
  const store = usePresetStore();
  const recipes = useContent((s) => s.recipes);
  const context = useStepContext();
  // a recipe set aside (or left at its interstitial): offer to resume it
  const savedRaw = useData((s) => s.user.settings[LAST_RECIPE_KEY]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- savedRecipe reads savedRaw
  const saved = useMemo(() => savedRecipe(), [savedRaw]);
  const daily = useMemo(() => {
    const id = defaultPresetId(store, "recipe");
    return (findPreset(store, "recipe", id, recipes ?? []) ??
      findPreset(store, "recipe", "daily"))! as Preset<RecipeData>;
  }, [store, recipes]);
  // counts at the moment of the last data change (no clock ticking here:
  // the panel never re-renders while you type)
  const view = useMemo(() => {
    const ctx = context(null, 1);
    const t = today(ctx.cards, ctx.now, sr);
    return {
      now: ctx.now,
      t,
      est: estimateMs(daily.data, ctx, averageAttemptMs(history)),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- context reads the same data
  }, [cards, sr, history, daily]);

  const toggle = () =>
    updateUser((u) => ({
      ...u,
      settings: { ...u.settings, [TODAY_COLLAPSED_KEY]: !collapsed },
    }));
  const startToday = () => beginRecipe(daily, null);
  const { t } = view;
  const caughtUp =
    t.due.length === 0 && t.learning.length === 0 && t.newLeft === 0;
  const extra = (q: string) => requestStart(q);
  const worst = () => {
    // the snippet you struggled with most recently
    const last = [...history].reverse().find((a) => a.accuracy < 1);
    const s = snippets.find(
      (x) => x.id === (last ?? history.at(-1))?.snippetId,
    );
    if (!s) return;
    const w = worstLines(
      s,
      history.filter((a) => a.snippetId === s.id),
      { now: view.now },
    );
    extra(chunkQuery(s.id, w.first, w.last));
  };
  const btn =
    "rounded px-2 py-0.5 text-xs text-sub hover:bg-sub-alt hover:text-text";

  return (
    <section
      data-testid="today-panel"
      data-collapsed={collapsed ? "1" : "0"}
      className="mb-3 rounded-lg bg-sub-alt/40 px-4 py-2"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <button
          type="button"
          className="text-text"
          data-testid="today-toggle"
          aria-expanded={!collapsed}
          onClick={toggle}
        >
          {collapsed ? "▸" : "▾"} today
        </button>
        {caughtUp ? (
          <span className="text-sub" data-testid="today-caught-up">
            all caught up
            {t.nextDue !== null &&
              ` · next review ${when(t.nextDue, view.now)}`}
          </span>
        ) : (
          <span
            className="font-code text-xs text-sub"
            data-testid="today-counts"
          >
            <span data-count="due">{t.due.length}</span> due ·{" "}
            <span data-count="learning">{t.learning.length}</span> learning ·{" "}
            <span data-count="new">{t.newLeft}</span> new · {span(view.est)}
          </span>
        )}
        {saved ? (
          <button
            type="button"
            className="ml-auto rounded bg-main px-3 py-0.5 text-xs text-bg"
            data-testid="today-resume"
            onClick={() =>
              resumeRecipe(
                saved.phase === "running"
                  ? { ...saved, phase: "next", query: null, stepRunId: null }
                  : saved,
              )
            }
          >
            resume {saved.name} · step{" "}
            {Math.min(saved.index + 1, saved.data.steps.length)}/
            {saved.data.steps.length}
          </button>
        ) : (
          <button
            type="button"
            className="ml-auto rounded bg-main px-3 py-0.5 text-xs text-bg"
            data-testid="today-start"
            onClick={startToday}
          >
            start today
          </button>
        )}
      </div>
      {!collapsed && caughtUp && (
        <div
          className="mt-1 flex flex-wrap gap-1 text-xs"
          data-testid="today-extras"
        >
          <span className="py-0.5 text-sub">extras:</span>
          <button
            type="button"
            className={btn}
            data-testid="today-sprint"
            onClick={() => extra("pmode=sprint&stream=60s")}
          >
            60 s sprint
          </button>
          <button
            type="button"
            className={btn}
            data-testid="today-drill"
            onClick={() => extra("pmode=symbol-drill&stream=60s")}
          >
            symbol drill
          </button>
          <button
            type="button"
            className={btn}
            data-testid="today-worst"
            onClick={worst}
            disabled={history.length === 0}
          >
            worst lines
          </button>
        </div>
      )}
      {!collapsed && !caughtUp && (
        <p className="mt-1 text-xs text-sub">
          {daily.name}: {daily.data.steps.length} steps, {span(view.est)}
        </p>
      )}
    </section>
  );
}
