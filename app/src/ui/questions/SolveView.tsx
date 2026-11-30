/**
 * Solve from blank (question track S5): a problem's prompt and its locked
 * signature (the prefill) above an empty body; submitting runs the
 * snippet's tests on the server (and the canonical problem's, for a
 * re-solve variant). Recorded on the snippet's typing card as a recall
 * attempt (mode "solve"; only the first submission). With a time cap
 * (Interview mode) the clock runs from when the problem is shown, there are
 * no hints, and the tests run once, at the end (or when the time is up).
 */
import { useRef, useState } from "react";
import type { IndexedSnippet } from "../../content/types.ts";
import type { AttemptRecord } from "../../data/schema.ts";
import { addAttempt } from "../../data/store.ts";
import { MAX_RECORDED_CODE } from "../../data/question-schema.ts";
import { nextToken } from "../../practice/question-hints.ts";
import { useBindings } from "../app-state.ts";
import {
  CodeBlock,
  InlineText,
  PromptText,
} from "../components/PromptText.tsx";
import { AttemptCap } from "../practice/AttemptCap.tsx";
import type { AttemptSettings } from "../practice/AttemptView.tsx";
import { requestStart } from "../practice/run-actions.ts";
import { comboFromEvent } from "../shortcuts.ts";
import { submitSolution, type Verdict } from "./answer-client.ts";
import { CodeInput, type CodeInputHandle } from "./CodeInput.tsx";

type Props = {
  snippet: IndexedSnippet;
  settings: AttemptSettings;
  sessionId: string | null;
  attemptKey: string;
  recipeRunId?: string;
  onRecorded: (r: AttemptRecord) => void;
  onNext: () => void;
  nextLabel: string;
};

/** The body's first line indentation (where you start typing). */
function bodyIndent(target: string): string {
  const first = target.split("\n").find((l) => l.trim()) ?? "";
  return first.slice(0, first.length - first.trimStart().length);
}

export function solveRecord(
  snippet: Pick<IndexedSnippet, "id" | "hash">,
  r: {
    verdict: Verdict;
    code: string;
    startedAt: string;
    firstInputMs: number | null;
    submitMs: number;
    hints: number;
    revealed: boolean;
    editorPresetId: string;
    sessionId: string | null;
    recipeRunId?: string;
  },
): AttemptRecord {
  return {
    v: 1,
    id: crypto.randomUUID(),
    snippetId: snippet.id,
    contentHash: snippet.hash,
    sessionId: r.sessionId,
    startedAt: r.startedAt,
    finishedAt: new Date().toISOString(),
    completed: r.verdict.ok,
    submittedWithMistakes: !r.verdict.ok,
    mistakesLeft: 0,
    // from memory, like lines fade 3 (S5)
    fadeLevel: 3,
    fadeSeed: 0,
    mistakeMode: "free",
    editorPresetId: r.editorPresetId,
    usedPrefill: true,
    activeMs: r.submitMs,
    effectiveChars: 0,
    cpm: 0,
    wpm: 0,
    keystrokes: 0,
    contentKeystrokes: 0,
    correctKeystrokes: 0,
    accuracy: r.verdict.ok ? 1 : 0,
    backspaces: 0,
    pasteAttempts: 0,
    errors: [],
    hesitations: [],
    hints: [],
    timePerLine: [],
    mode: "solve",
    ...(r.revealed ? { revealed: true as const } : {}),
    ...(r.recipeRunId ? { recipeRunId: r.recipeRunId } : {}),
    solve: {
      ok: r.verdict.ok,
      verdict: r.verdict.kind,
      reason: r.verdict.reason.slice(0, 500),
      code: r.code.slice(0, MAX_RECORDED_CODE),
      firstInputMs: r.firstInputMs,
      submitMs: r.submitMs,
      hints: r.hints,
    },
  };
}

export function SolveView({
  snippet,
  settings,
  sessionId,
  attemptKey,
  recipeRunId,
  onRecorded,
  onNext,
  nextLabel,
}: Props) {
  const bindings = useBindings();
  const cap = settings.session.attemptCap ?? null;
  const code = useRef<CodeInputHandle>(null);
  const [shownAt] = useState(() => performance.now());
  const [startedAt] = useState(() => new Date().toISOString());
  const firstInput = useRef<number | null>(null);
  const [status, setStatus] = useState<"answering" | "running" | "feedback">(
    "answering",
  );
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [recorded, setRecorded] = useState(false);
  const [hints, setHints] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const nextBtn = useRef<HTMLButtonElement>(null);
  const indent = bodyIndent(snippet.target);

  const submit = async () => {
    if (status !== "answering") return;
    const body = code.current?.value() ?? "";
    const submitMs = Math.round(performance.now() - shownAt);
    setStatus("running");
    const v = await submitSolution(snippet.id, body);
    setVerdict(v);
    if (v.kind === "invalid") {
      setStatus("answering");
      return;
    }
    if (!recorded) {
      const rec = solveRecord(snippet, {
        verdict: v,
        code: body,
        startedAt,
        firstInputMs: firstInput.current,
        submitMs,
        hints,
        revealed,
        editorPresetId: settings.editorPresetId,
        sessionId,
        ...(recipeRunId ? { recipeRunId } : {}),
      });
      void addAttempt(rec);
      onRecorded(rec);
      setRecorded(true);
    }
    setStatus("feedback");
    requestAnimationFrame(() => nextBtn.current?.focus());
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const combo = comboFromEvent(e.nativeEvent);
    if (!combo) return;
    if (combo === bindings.hint && !cap && status === "answering") {
      e.preventDefault();
      e.stopPropagation();
      const t = nextToken(code.current?.value() ?? "", snippet.target);
      setHints((h) => h + 1);
      setHint(
        t === null
          ? "Your code has every token of the standard solution."
          : `next: ${t}`,
      );
    } else if (combo === bindings.reveal && !cap) {
      e.preventDefault();
      e.stopPropagation();
      setRevealed(true);
    } else if (combo === bindings.submit && status === "answering") {
      e.preventDefault();
      e.stopPropagation();
      void submit();
    } else if (
      e.key === "Enter" &&
      status === "feedback" &&
      ((e.target as HTMLElement).tagName !== "BUTTON" ||
        e.target === nextBtn.current)
    ) {
      e.preventDefault();
      onNext();
    }
  };

  return (
    <div
      className="space-y-3"
      onKeyDownCapture={onKeyDown}
      data-testid="solve"
      data-snippet={snippet.id}
      data-status={status}
    >
      <div className="flex items-baseline gap-3 text-xs text-sub">
        <span className="rounded bg-sub-alt px-2 py-0.5 text-main">
          solve from blank
        </span>
        <span>{snippet.title}</span>
        <span className="ml-auto opacity-70">
          {cap
            ? "tests run once, at the end"
            : `${bindings.hint} hint · ${bindings.reveal} reveal`}
        </span>
      </div>
      {cap ? (
        <AttemptCap
          key={attemptKey}
          seconds={cap}
          onTimeUp={() => void submit()}
        />
      ) : null}
      {snippet.prompt && (
        <div
          className="text-[15px] leading-6 text-text"
          data-testid="solve-prompt"
        >
          <PromptText text={snippet.prompt} />
        </div>
      )}
      <CodeInput
        key={attemptKey}
        handle={code}
        initial={indent}
        prefix={snippet.prefill}
        behavior={settings.behavior}
        appearance={settings.appearance}
        readOnly={status !== "answering"}
        autoFocus
        onFirstInput={() => {
          firstInput.current ??= Math.round(performance.now() - shownAt);
        }}
        onSubmit={() => void submit()}
      />
      {hint && status === "answering" && (
        <p className="font-code text-sm text-sub" data-testid="solve-hint">
          hint · {hint}
        </p>
      )}
      {revealed && status === "answering" && (
        <CodeBlock code={snippet.target} testId="solve-revealed" />
      )}
      {status === "answering" && (
        <div className="flex items-center gap-3 text-sm">
          <button
            type="button"
            data-testid="solve-submit"
            className="rounded bg-main px-3 py-1 text-bg"
            onClick={() => void submit()}
          >
            run the tests
          </button>
          <span className="text-xs text-sub">Ctrl+Enter</span>
          {verdict?.kind === "invalid" && (
            <span className="text-sm text-error">{verdict.reason}</span>
          )}
        </div>
      )}
      {status === "running" && (
        <p className="text-sm text-sub" data-testid="solve-running">
          running the tests…
        </p>
      )}
      {status === "feedback" && verdict && (
        <div
          className="space-y-2 rounded bg-sub-alt/40 p-3"
          data-testid="solve-feedback"
          data-ok={verdict.ok}
        >
          <p className={verdict.ok ? "text-main" : "text-error"}>
            <span className="mr-2 text-lg">{verdict.ok ? "✓" : "✗"}</span>
            <span data-testid="solve-reason">
              <InlineText text={verdict.reason} />
            </span>
          </p>
          {verdict.detail && (
            <pre className="overflow-x-auto rounded bg-bg/60 px-2 py-1 font-code text-xs text-sub">
              {verdict.detail}
            </pre>
          )}
          <p className="text-xs text-sub">standard solution</p>
          <CodeBlock
            code={[snippet.prefill, snippet.target].filter(Boolean).join("\n")}
            testId="solve-standard"
          />
          {snippet.notes && (
            <p className="text-sm text-sub">
              <InlineText text={snippet.notes} />
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3 pt-1 text-sm">
            <button
              ref={nextBtn}
              type="button"
              data-testid="solve-next"
              className="rounded bg-main px-3 py-1 text-bg"
              onClick={onNext}
            >
              {nextLabel} ↵
            </button>
            {!cap && (
              <button
                type="button"
                data-testid="solve-retry"
                className="text-sub hover:text-text"
                onClick={() => {
                  setStatus("answering");
                  requestAnimationFrame(() => code.current?.focus());
                }}
              >
                try again
              </button>
            )}
            <button
              type="button"
              data-testid="solve-type-it"
              className="text-sub hover:text-text"
              onClick={() =>
                requestStart(
                  new URLSearchParams({
                    ids: snippet.id,
                    size: "all",
                    fade: "0",
                  }).toString(),
                )
              }
            >
              type it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
