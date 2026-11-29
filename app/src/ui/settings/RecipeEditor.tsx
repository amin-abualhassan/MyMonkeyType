/**
 * The recipe editor (docs/PLAN_PHASE2.md P2-6): pick a recipe, change its
 * steps (add, remove, duplicate, reorder by drag or Alt+↑/↓), see the
 * estimated total time, then save it with the usual preset operations.
 *
 * A step's source is "auto" (what the mode picks by itself), a practice
 * preset, or your own filters. Its "settings" panel uses the setup drawer's
 * own controls (filters, order, session options); "use last setup" copies
 * the setup you practised last. No query text is shown anywhere.
 */
import { useMemo, useState } from "react";
import { useData } from "../../data/store.ts";
import { FADE_STYLES, type FadeStyle } from "../../engine/fade-styles.ts";
import {
  averageAttemptMs,
  estimateMs,
  estimateStepMs,
  moveStep,
  NEW_STEP,
  RECIPE_MODE_LABELS,
  RECIPE_MODES,
  stepFromLastSetup,
  stepSetup,
  withStepSetup,
  type RecipeData,
  type RecipeMode,
  type RecipeStep,
} from "../../practice/recipes.ts";
import { selectSnippets, type PracticeSetup } from "../../content/filters.ts";
import { useContent } from "../../content/store.ts";
import { usePresets } from "../app-state.ts";
import { FilterSections } from "../components/FilterSections.tsx";
import { useStepContext } from "../practice/RecipeHost.tsx";
import { useFilterEnv } from "../practice/selection.ts";
import { SessionSection, SortSection } from "../practice/SetupSections.tsx";
import { PresetManager } from "./PresetManager.tsx";

const field =
  "rounded bg-sub-alt px-1.5 py-0.5 text-xs text-text outline-none focus:ring-1 focus:ring-main";
const btn =
  "rounded px-1.5 py-0.5 text-xs text-sub hover:bg-sub-alt hover:text-text disabled:opacity-30";

const FADE_LEVELS = ["auto", 0, 1, 2, 3] as const;

const minutes = (ms: number) =>
  ms < 60_000 ? "under a minute" : `about ${Math.round(ms / 60_000)} min`;

export function RecipeEditor({ lastQuery }: { lastQuery: string }) {
  const recipes = usePresets("recipe");
  const practice = usePresets("practice");
  const history = useData((s) => s.attempts);
  const context = useStepContext();
  const [draft, setDraft] = useState<{ base: string; data: RecipeData }>(
    () => ({ base: recipes[0]!.id, data: recipes[0]!.data }),
  );
  const [dragging, setDragging] = useState<number | null>(null);
  // the step whose settings panel is open
  const [open, setOpen] = useState<number | null>(null);
  const snippets = useContent((s) => s.snippets);
  const env = useFilterEnv();
  const steps = draft.data.steps;

  const est = useMemo(() => {
    const ctx = context(null, 1);
    const per = averageAttemptMs(history, ctx.snippets);
    return {
      total: estimateMs(draft.data, ctx, per),
      each: draft.data.steps.map((s) => estimateStepMs(s, ctx, per)),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- context reads the same data
  }, [draft.data, history]);

  const setSteps = (next: RecipeStep[]) =>
    setDraft((d) => ({ ...d, data: { ...d.data, steps: next } }));
  const setStep = (i: number, patch: Partial<RecipeStep>) =>
    setSteps(steps.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const move = (from: number, to: number) => {
    setSteps(moveStep(steps, from, to));
    setOpen(null);
  };
  const editSetup = (i: number, next: PracticeSetup) =>
    setStep(i, withStepSetup(steps[i]!, next));

  const sourceKind = (s: RecipeStep) =>
    s.source === "auto"
      ? "auto"
      : s.source.startsWith("preset:")
        ? s.source
        : "custom";

  return (
    <div className="space-y-3" data-testid="recipe-editor">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-sub">edit</span>
        <select
          className={field}
          data-testid="recipe-base"
          value={draft.base}
          onChange={(e) => {
            const p = recipes.find((r) => r.id === e.target.value);
            if (p) setDraft({ base: p.id, data: p.data });
          }}
        >
          {recipes.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1 text-xs text-sub">
          <input
            type="checkbox"
            data-testid="recipe-pin-one"
            checked={draft.data.pinOne === true}
            onChange={(e) =>
              setDraft((d) => {
                const { pinOne: _drop, ...rest } = d.data;
                return {
                  ...d,
                  data: e.target.checked ? { ...rest, pinOne: true } : rest,
                };
              })
            }
          />
          every step on one problem
        </label>
        <span
          className="ml-auto font-code text-xs text-sub"
          data-testid="recipe-estimate"
          data-ms={Math.round(est.total)}
        >
          {steps.length} step{steps.length === 1 ? "" : "s"} ·{" "}
          {minutes(est.total)}
        </span>
      </div>
      <ol
        className="divide-y divide-sub-alt rounded bg-bg ring-1 ring-sub-alt"
        data-testid="recipe-steps-editor"
      >
        {steps.map((s, i) => (
          <li
            key={i}
            data-step-row={i}
            draggable
            tabIndex={-1}
            onDragStart={() => setDragging(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (dragging !== null) move(dragging, i);
              setDragging(null);
            }}
            onKeyDown={(e) => {
              if (!e.altKey) return;
              if (e.key === "ArrowUp") {
                e.preventDefault();
                move(i, i - 1);
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                move(i, i + 1);
              }
            }}
            className={`flex flex-wrap items-center gap-2 px-3 py-1.5 ${
              dragging === i ? "opacity-50" : ""
            }`}
          >
            <span className="cursor-grab text-sub" title="drag, or Alt+↑/↓">
              ⠿ {i + 1}.
            </span>
            <select
              className={field}
              data-field="mode"
              aria-label="mode"
              value={s.mode}
              onChange={(e) =>
                setStep(i, { mode: e.target.value as RecipeMode })
              }
            >
              {RECIPE_MODES.map((m) => (
                <option key={m} value={m}>
                  {RECIPE_MODE_LABELS[m]}
                </option>
              ))}
            </select>
            <select
              className={field}
              data-field="source"
              aria-label="source"
              value={sourceKind(s)}
              onChange={(e) => {
                const v = e.target.value;
                setStep(i, { source: v === "custom" ? "q:" : v });
                if (v === "custom") setOpen(i);
              }}
            >
              <option value="auto">auto source</option>
              {practice.map((p) => (
                <option key={p.id} value={`preset:${p.id}`}>
                  preset: {p.name}
                </option>
              ))}
              <option value="custom">your own filters</option>
            </select>

            <input
              type="number"
              min={1}
              className={`${field} w-16 disabled:opacity-30`}
              data-field="size"
              aria-label="size"
              disabled={s.size.kind === "limit"}
              value={s.size.kind === "limit" ? "" : s.size.n}
              onChange={(e) =>
                setStep(i, {
                  size: {
                    kind: s.size.kind,
                    n: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                  },
                })
              }
            />
            <select
              className={field}
              data-field="size-kind"
              aria-label="size unit"
              value={s.size.kind}
              onChange={(e) =>
                setStep(i, {
                  size: {
                    kind: e.target.value as "count" | "seconds" | "limit",
                    n: Math.max(1, s.size.n),
                  },
                })
              }
            >
              <option value="count">items</option>
              <option value="seconds">seconds</option>
              <option value="limit">up to today&apos;s limit</option>
            </select>
            <select
              className={field}
              data-field="fade"
              aria-label="fade"
              value={String(s.fade.level)}
              onChange={(e) => {
                const v = e.target.value;
                setStep(i, {
                  fade: {
                    ...s.fade,
                    level: v === "auto" ? "auto" : (Number(v) as 0 | 1 | 2 | 3),
                  },
                });
              }}
            >
              {FADE_LEVELS.map((l) => (
                <option key={l} value={String(l)}>
                  fade {l}
                </option>
              ))}
            </select>
            <select
              className={field}
              data-field="fade-style"
              aria-label="fade style"
              value={s.fade.style}
              onChange={(e) =>
                setStep(i, {
                  fade: { ...s.fade, style: e.target.value as FadeStyle },
                })
              }
            >
              {FADE_STYLES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-1 text-xs text-sub">
              <input
                type="checkbox"
                data-field="skip-if-empty"
                checked={s.skipIfEmpty}
                onChange={(e) => setStep(i, { skipIfEmpty: e.target.checked })}
              />
              skip if empty
            </label>
            <span className="font-code text-[11px] text-sub">
              {minutes(est.each[i] ?? 0)}
            </span>
            <span className="ml-auto flex gap-0.5">
              <button
                type="button"
                className={btn}
                data-action="step-settings"
                aria-expanded={open === i}
                onClick={() => setOpen(open === i ? null : i)}
              >
                settings {open === i ? "▴" : "▾"}
              </button>
              <button
                type="button"
                className={btn}
                data-action="up"
                aria-label="move up"
                disabled={i === 0}
                onClick={() => move(i, i - 1)}
              >
                ↑
              </button>
              <button
                type="button"
                className={btn}
                data-action="down"
                aria-label="move down"
                disabled={i === steps.length - 1}
                onClick={() => move(i, i + 1)}
              >
                ↓
              </button>
              <button
                type="button"
                className={btn}
                data-action="duplicate-step"
                onClick={() =>
                  setSteps([...steps.slice(0, i + 1), s, ...steps.slice(i + 1)])
                }
              >
                duplicate
              </button>
              <button
                type="button"
                className={btn}
                data-action="remove-step"
                disabled={steps.length === 1}
                onClick={() => {
                  setSteps(steps.filter((_, j) => j !== i));
                  setOpen(null);
                }}
              >
                remove
              </button>
            </span>
            {open === i && (
              <StepSettings
                index={i}
                step={s}
                lastQuery={lastQuery}
                matching={
                  s.source.startsWith("q:")
                    ? selectSnippets(snippets, stepSetup(s), env).matching
                        .length
                    : null
                }
                presetName={
                  s.source.startsWith("preset:")
                    ? (practice.find((p) => `preset:${p.id}` === s.source)
                        ?.name ?? s.source.slice(7))
                    : null
                }
                onSetup={(next) => editSetup(i, next)}
                onUseLast={() => setStep(i, stepFromLastSetup(s, lastQuery))}
                onClose={() => setOpen(null)}
              />
            )}
          </li>
        ))}
      </ol>
      <button
        type="button"
        className={btn}
        data-testid="recipe-add-step"
        onClick={() => {
          setSteps([...steps, NEW_STEP]);
          setOpen(steps.length);
        }}
      >
        + add step
      </button>
      <PresetManager kind="recipe" current={draft.data} />
    </div>
  );
}

/** One step's settings: the setup drawer's own controls, point and click. */
function StepSettings({
  index,
  step,
  lastQuery,
  matching,
  presetName,
  onSetup,
  onUseLast,
  onClose,
}: {
  index: number;
  step: RecipeStep;
  lastQuery: string;
  /** snippets the step's own filters match (null: not a custom source) */
  matching: number | null;
  presetName: string | null;
  onSetup: (s: PracticeSetup) => void;
  onUseLast: () => void;
  onClose: () => void;
}) {
  const setup = stepSetup(step);
  return (
    <div
      className="mt-2 w-full basis-full space-y-5 rounded bg-sub-alt/30 p-4"
      data-step-settings={index}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs text-sub">
        <span className="text-sm text-text">
          step {index + 1}: what to practise
        </span>
        {matching !== null ? (
          <span data-testid="step-matching">{matching} matching</span>
        ) : presetName !== null ? (
          <span>the filters of the practice preset “{presetName}”</span>
        ) : (
          <span>
            picked by the step's mode (due cards, new cards, idioms for a
            sprint…)
          </span>
        )}
        <button
          type="button"
          className={`${btn} ml-auto`}
          data-action="use-last"
          disabled={!lastQuery}
          title="your last practice setup: its filters and options"
          onClick={onUseLast}
        >
          use last setup
        </button>
        <button
          type="button"
          className={btn}
          data-action="close-settings"
          onClick={onClose}
        >
          done
        </button>
      </div>
      {matching !== null && (
        <>
          <FilterSections
            filters={setup.filters}
            onChange={(filters) => onSetup({ ...setup, filters })}
          />
          <SortSection setup={setup} onChange={onSetup} testPrefix="step" />
        </>
      )}
      <SessionSection
        session={setup.session}
        set={(key, value) =>
          onSetup({ ...setup, session: { ...setup.session, [key]: value } })
        }
        testPrefix="step"
        sectionTestId="step-session"
        title="options"
        hide={{
          mode: true,
          fadeStyle: true,
          stream: true,
          size: true,
          fade: true,
        }}
      />
    </div>
  );
}
