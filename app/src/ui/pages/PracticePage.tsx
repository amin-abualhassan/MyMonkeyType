import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { useContent } from "../../content/store.ts";
import { builtinEditorPreset } from "../../editor/behavior.ts";
import { DEFAULT_APPEARANCE } from "../../editor/monaco-options.ts";
import type {
  AttemptResult,
  LiveState,
  SessionConfig,
} from "../../editor/session.ts";
import { applyMonacoTheme } from "../../editor/theme.ts";
import { DEFAULT_PALETTE, getPalette } from "../../theme/palette.ts";
import { readPracticeParams } from "../practice/practice-params.ts";
import { TypingView } from "../practice/TypingView.tsx";

applyMonacoTheme(getPalette(DEFAULT_PALETTE)!);

const fmtTime = (ms: number) => `${(ms / 1000).toFixed(1)}s`;
const pct = (x: number) => `${Math.round(x * 100)}%`;

export function PracticePage() {
  const [search] = useSearchParams();
  const params = useMemo(() => readPracticeParams(search), [search]);
  const snippets = useContent((s) => s.snippets);
  const snippet =
    snippets.find((s) => s.id === params.snippetId) ?? snippets[0];
  const [attempt, setAttempt] = useState(0);
  const [live, setLive] = useState<LiveState | null>(null);
  const [result, setResult] = useState<AttemptResult | null>(null);

  const config = useMemo<SessionConfig | null>(() => {
    if (!snippet) return null;
    const preset = builtinEditorPreset(params.editorPresetId);
    return {
      snippet: {
        id: snippet.id,
        prefill: snippet.prefill,
        target: snippet.target,
        hash: snippet.hash,
      },
      behavior: {
        ...preset.behavior,
        ...(params.mode ? { mistakeMode: params.mode } : {}),
      },
      editorPresetId: preset.id,
      appearance: {
        ...DEFAULT_APPEARANCE,
        fontFamily: params.font,
        fontSize: params.size,
        lineHeight: Math.round(params.size * 1.6),
        lineNumbers: params.lineNumbers,
        ligatures: params.ligatures,
      },
      usePrefill: params.prefill,
      fadeLevel: params.fade,
      fadeSeed: params.seed + attempt,
      showShape: params.shape,
      idleMs: 10_000,
      hesitationMs: 2_000,
    };
  }, [snippet, params, attempt]);

  if (!snippet || !config) {
    return (
      <section data-testid="page-practice" className="py-10 text-sub">
        No snippets yet: add files under content/.
      </section>
    );
  }

  const lines =
    (config.usePrefill ? snippet.prefill.split("\n").length : 0) +
    snippet.typedLines;
  const heightPx = Math.min(lines + 2, 18) * config.appearance.lineHeight + 24;
  const attemptKey = `${snippet.id}|${snippet.hash}|${search.toString()}|${attempt}`;
  const restart = () => {
    setResult(null);
    setLive(null);
    setAttempt((n) => n + 1);
  };

  return (
    <section data-testid="page-practice" className="mx-auto max-w-5xl py-4">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h1 className="text-xl text-text" data-testid="snippet-title">
          {snippet.title}
        </h1>
        <div className="flex gap-2 font-code text-xs text-sub">
          <span>{config.editorPresetId}</span>
          <span>·</span>
          <span data-testid="mode">{config.behavior.mistakeMode}</span>
          <span>·</span>
          <span>fade {config.fadeLevel}</span>
        </div>
      </div>

      {config.fadeLevel === 3 && (
        <p
          data-testid="prompt-panel"
          className="mb-4 rounded-lg bg-sub-alt p-4 text-sm text-text"
        >
          {snippet.prompt ?? snippet.title}
        </p>
      )}

      <div
        className="mb-3 flex h-6 gap-6 font-code text-lg text-main"
        data-testid="live-stats"
      >
        {live && live.status !== "ready" && (
          <>
            <span data-testid="live-time">{fmtTime(live.elapsedMs)}</span>
            <span>{Math.round(live.cpm)} cpm</span>
            <span>{pct(live.accuracy)} acc</span>
            <span>{pct(live.progress)}</span>
          </>
        )}
      </div>

      <TypingView
        config={config}
        attemptKey={attemptKey}
        heightPx={heightPx}
        onLive={setLive}
        onComplete={setResult}
      />

      {result && (
        <div
          data-testid="attempt-result"
          className="mt-6 flex items-center gap-8 font-code text-text"
        >
          <span data-testid="result-status">
            {result.completed ? "complete" : "submitted"}
          </span>
          <span>{fmtTime(result.metrics.activeMs)}</span>
          <span>{Math.round(result.metrics.cpm)} cpm</span>
          <span>{pct(result.metrics.accuracy)} acc</span>
          <span>{result.metrics.errors.length} errors</span>
          <button
            type="button"
            className="text-sub hover:text-text"
            onClick={restart}
          >
            again
          </button>
        </div>
      )}
    </section>
  );
}
