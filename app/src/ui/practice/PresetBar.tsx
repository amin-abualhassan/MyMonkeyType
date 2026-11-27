import { SORT_LABELS, type PracticeSetup } from "../../content/filters.ts";
import { progressLabel, type RunState } from "../../practice/session-runner.ts";
import { useLayoutEffect, useRef } from "react";

function sizeLabel(s: PracticeSetup["session"]["size"]): string {
  if (s.kind === "all") return "all";
  return s.kind === "minutes" ? `${s.n} min` : `${s.n} snippets`;
}

/** Compact chips for the active setup (Monkeytype-style); opens the setup drawer. */
export function PresetBar({
  setup,
  matching,
  run,
  editorName,
  onOpen,
  onRestart,
  onSkip,
  recipeLabel,
  onEndRecipe,
}: {
  recipeLabel?: string;
  /** leave the recipe for now (it can be resumed from the Today panel) */
  onEndRecipe?: () => void;
  setup: PracticeSetup;
  matching: number;
  run: RunState | null;
  editorName: string;
  onOpen: () => void;
  onRestart: () => void;
  onSkip: () => void;
}) {
  const chip = "rounded bg-sub-alt px-2 py-1 text-xs text-sub hover:text-text";
  const s = setup.session;
  return (
    <div
      className="mb-5 flex flex-wrap items-center gap-2"
      data-testid="preset-bar"
    >
      <button
        type="button"
        className={chip}
        onClick={onOpen}
        data-testid="open-setup"
        title="practice setup (Alt+P)"
      >
        ⚙ {matching} matching
      </button>
      <button type="button" className={chip} onClick={onOpen}>
        {SORT_LABELS[setup.sort]}
      </button>
      <button type="button" className={chip} onClick={onOpen}>
        {sizeLabel(s.size)}
        {s.repeatEach > 1 ? ` ×${s.repeatEach}` : ""}
        {s.repeatUntilAccuracy !== null
          ? ` until ${Math.round(s.repeatUntilAccuracy * 100)}%`
          : ""}
      </button>
      <button type="button" className={chip} onClick={onOpen}>
        fade {s.fade}
      </button>
      <button type="button" className={chip} onClick={onOpen}>
        {editorName}
      </button>
      {recipeLabel && (
        <span
          className="rounded bg-main/15 px-2 py-1 text-xs text-main"
          data-testid="recipe-progress"
        >
          {recipeLabel}
          {onEndRecipe && (
            <button
              type="button"
              className="ml-2 text-sub hover:text-text"
              data-testid="recipe-leave"
              title="leave the recipe (resume it from Today)"
              onClick={onEndRecipe}
            >
              ×
            </button>
          )}
        </span>
      )}
      {run && !run.finished && (
        <>
          <RunProgress run={run} />
          <button
            type="button"
            className={chip}
            onClick={onRestart}
            data-testid="run-restart"
            title="restart (Alt+R)"
          >
            ↻
          </button>
          <button
            type="button"
            className={chip}
            onClick={onSkip}
            data-testid="run-skip"
            title="skip (Alt+N)"
          >
            skip →
          </button>
        </>
      )}
    </div>
  );
}

/**
 * "3 / 10", or the time left in a timed session. Writes its own text once a
 * second instead of re-rendering the page while you type (§6.5).
 */
function RunProgress({ run }: { run: RunState }) {
  const el = useRef<HTMLSpanElement>(null);
  // the text is only ever written here (before paint), never by React
  useLayoutEffect(() => {
    const paint = () => {
      if (el.current) el.current.textContent = progressLabel(run, Date.now());
    };
    paint();
    if (run.settings.size.kind !== "minutes") return;
    const timer = setInterval(paint, 1000);
    return () => clearInterval(timer);
  }, [run]);
  return (
    <span
      ref={el}
      className="ml-auto font-code text-sm text-main tabular-nums"
      data-testid="run-progress"
    />
  );
}
