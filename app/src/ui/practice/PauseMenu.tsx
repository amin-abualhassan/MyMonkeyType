/** Esc during a session: resume, restart, skip, setup, end. */
export function PauseMenu({
  onResume,
  onRestart,
  onSkip,
  onSetup,
  onEnd,
}: {
  onResume: () => void;
  onRestart: () => void;
  onSkip: () => void;
  onSetup: () => void;
  onEnd: () => void;
}) {
  const btn = "w-full rounded px-4 py-2 text-left text-text hover:bg-sub-alt";
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-bg/80"
      data-testid="pause-menu"
    >
      <div className="w-72 space-y-1 rounded-lg bg-bg p-3 ring-1 ring-sub-alt">
        <p className="px-4 pb-2 text-sm text-sub">paused</p>
        <button
          type="button"
          className={btn}
          onClick={onResume}
          autoFocus
          data-testid="pause-resume"
        >
          resume <span className="text-sub">esc</span>
        </button>
        <button
          type="button"
          className={btn}
          onClick={onRestart}
          data-testid="pause-restart"
        >
          restart snippet
        </button>
        <button
          type="button"
          className={btn}
          onClick={onSkip}
          data-testid="pause-skip"
        >
          skip snippet
        </button>
        <button type="button" className={btn} onClick={onSetup}>
          practice setup
        </button>
        <button
          type="button"
          className={btn}
          onClick={onEnd}
          data-testid="pause-end"
        >
          end session
        </button>
      </div>
    </div>
  );
}
