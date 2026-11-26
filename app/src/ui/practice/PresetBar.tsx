import { SORT_LABELS, type PracticeSetup } from "../../content/filters.ts";
import { progressLabel, type RunState } from "../../practice/session-runner.ts";
import { useNow } from "../use-now.ts";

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
}: {
  setup: PracticeSetup;
  matching: number;
  run: RunState | null;
  editorName: string;
  onOpen: () => void;
  onRestart: () => void;
  onSkip: () => void;
}) {
  const now = useNow();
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
      {run && !run.finished && (
        <>
          <span
            className="ml-auto font-code text-sm text-main"
            data-testid="run-progress"
          >
            {progressLabel(run, now)}
          </span>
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
