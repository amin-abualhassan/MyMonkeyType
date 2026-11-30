/**
 * One question of the question track (S2.3, S2.4, S4): the prompt, the input
 * for its type, submission through `/api/answer`, then the feedback. Only
 * the first submission is recorded (and decides the rating); Try again lets
 * you go on answering. `Ctrl+;` hints, `Ctrl+'` reveals (either rates Again).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CODE_TYPES,
  parsonsLines,
  templateParts,
  type ChoiceOption,
  type PatternOption,
  type PublicConcept,
  type PublicQuestion,
} from "../../content/question-types.ts";
import {
  recordedAnswer,
  type QuestionAttempt,
} from "../../data/question-schema.ts";
import { addQuestionAttempt, updateUser, useData } from "../../data/store.ts";
import { shuffled } from "../../practice/concepts.ts";
import {
  answerTypeHint,
  nextToken,
  optionToRemove,
  placeOneLine,
} from "../../practice/question-hints.ts";
import { useBindings } from "../app-state.ts";
import {
  CodeBlock,
  InlineText,
  PromptText,
} from "../components/PromptText.tsx";
import type { AttemptSettings } from "../practice/AttemptView.tsx";
import { comboFromEvent } from "../shortcuts.ts";
import { submitAnswer, type Verdict } from "./answer-client.ts";
import { CodeInput, type CodeInputHandle } from "./CodeInput.tsx";
import {
  ComplexityInput,
  FillInput,
  OptionsInput,
  ValueInput,
  type ShownOption,
} from "./inputs.tsx";
import { ParsonsInput, type ParsonsRow } from "./ParsonsInput.tsx";
import { TypeItOverlay } from "./TypeItOverlay.tsx";

export type QuestionPhase = NonNullable<QuestionAttempt["phase"]>;

export type QuestionOutcome = {
  conceptId: string;
  questionId: string;
  type: PublicQuestion["type"];
  /** the recorded attempt (null when skipped unanswered) */
  attemptId: string | null;
  ok: boolean | null;
  hints: number;
  revealed: boolean;
};

type Props = {
  concept: PublicConcept;
  question: PublicQuestion;
  phase: QuestionPhase;
  seed: number;
  settings: AttemptSettings;
  sessionId: string | null;
  recipeRunId?: string;
  autoAdvance: boolean;
  onNext: (r: QuestionOutcome) => void;
  nextLabel?: string;
};

export const TYPE_LABELS: Record<PublicQuestion["type"], string> = {
  write: "write the code",
  predict: "predict the output",
  choice: "choose",
  fill: "fill in the blanks",
  fix: "fix the bug",
  parsons: "order the lines",
  trace: "trace it",
  pattern: "name the pattern",
  complexity: "complexity",
};

const DEFAULT_PROMPTS: Partial<Record<PublicQuestion["type"], string>> = {
  predict: "What does this give?",
  trace: "What is the value at the marked line?",
  complexity: "What are the time and space complexity?",
  fix: "Fix the bug.",
};

const patternLabel = (p: string) => p.replace(/-/g, " ");

function hashSeed(s: string, n: number): number {
  let h = n | 0;
  for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
  return Math.abs(h);
}

type Draft = {
  value: string;
  fill: string[];
  rows: ParsonsRow[];
  picked: Set<number>;
  cx: { time: string | null; space: string | null };
};

export function QuestionView({
  concept,
  question: q,
  phase,
  seed,
  settings,
  sessionId,
  recipeRunId,
  autoAdvance,
  onNext,
  nextLabel = "next",
}: Props) {
  const bindings = useBindings();
  const qseed = useMemo(() => hashSeed(q.id, seed), [q.id, seed]);
  const lines = useMemo(
    () => (q.type === "parsons" ? parsonsLines(q) : []),
    [q],
  );
  const standardRows = useMemo(
    () =>
      lines.flatMap((l, i) => (l.distractor ? [] : [{ i, indent: l.indent }])),
    [lines],
  );
  const options = (q.options ?? []) as (ChoiceOption | PatternOption)[];
  const order = useMemo(
    () =>
      q.type === "parsons"
        ? shuffled(lines.length, qseed)
        : shuffled(options.length, qseed),
    [q.type, lines.length, options.length, qseed],
  );
  const userIndent = q.indent === "user";
  const [draft, setDraft] = useState<Draft>(() => ({
    value: "",
    fill: q.template ? templateParts(q.template).fillers.map(() => "") : [],
    rows: order.map((i) => ({
      i,
      indent: userIndent ? 0 : (lines[i]?.indent ?? 0),
      excluded: false,
    })),
    picked: new Set(),
    cx: { time: null, space: null },
  }));
  const code = useRef<CodeInputHandle>(null);
  const [shownAt] = useState(() => performance.now());
  const [startedAt] = useState(() => new Date().toISOString());
  const firstInput = useRef<number | null>(null);
  const [status, setStatus] = useState<"answering" | "running" | "feedback">(
    "answering",
  );
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [first, setFirst] = useState<{ id: string; ok: boolean } | null>(null);
  const [hints, setHints] = useState(0);
  const [hintText, setHintText] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [removed, setRemoved] = useState<Set<number>>(new Set());
  const [removedChips, setRemovedChips] = useState<Set<string>>(new Set());
  const [typing, setTyping] = useState(false);
  const [saved, setSaved] = useState(false);
  const [lastCode, setLastCode] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);
  const myVersions = useData((s) => s.user.myVersions);

  const touch = () => {
    firstInput.current ??= Math.round(performance.now() - shownAt);
  };
  const set = (change: Partial<Draft>) => {
    touch();
    setDraft((d) => ({ ...d, ...change }));
  };

  const answerPayload = (): unknown => {
    switch (q.type) {
      case "write":
      case "fix":
        return code.current?.value() ?? "";
      case "predict":
      case "trace":
        return draft.value;
      case "fill":
        return draft.fill;
      case "parsons":
        return {
          lines: draft.rows
            .filter((r) => !r.excluded)
            .map((r) => ({ i: r.i, indent: r.indent })),
        };
      case "choice":
      case "pattern":
        return [...draft.picked].sort((a, b) => a - b);
      case "complexity":
        return draft.cx;
    }
  };

  /** records the first submission (or a reveal); returns the attempt's id */
  const record = (v: Verdict, payload: unknown, submitMs: number): string => {
    const id = crypto.randomUUID();
    const wrong =
      q.type === "parsons"
        ? (v.wrongPicked ?? [])
        : q.type === "choice" || q.type === "pattern"
          ? (v.wrongPicked ?? [])
          : [];
    const attempt: QuestionAttempt = {
      v: 1,
      track: "question",
      id,
      kind: "answer",
      conceptId: concept.id,
      questionId: q.id,
      type: q.type,
      startedAt: startedAt,
      finishedAt: new Date().toISOString(),
      firstInputMs: firstInput.current,
      submitMs,
      answer: recordedAnswer(payload),
      ok: v.ok,
      verdict: v.kind,
      reason: v.reason.slice(0, 500),
      hints,
      revealed,
      matchedStandard:
        typeof v.matchedStandard === "boolean" ? v.matchedStandard : null,
      ...(wrong.length ? { wrongOptions: wrong } : {}),
      phase,
      sessionId,
      ...(recipeRunId ? { recipeRunId } : {}),
    };
    void addQuestionAttempt(attempt);
    setFirst({ id, ok: v.ok });
    return id;
  };

  const submit = async () => {
    if (status !== "answering") return;
    const payload = answerPayload();
    const submitMs = Math.round(performance.now() - shownAt);
    if (q.type === "write" || q.type === "fix") setLastCode(String(payload));
    setStatus("running");
    const v = await submitAnswer(q.id, payload);
    // a grader that can't be reached is not your answer: nothing recorded
    if (v.kind === "invalid" && !first && /server|grader/.test(v.reason)) {
      setVerdict(v);
      setStatus("answering");
      return;
    }
    if (v.kind === "invalid") {
      setVerdict(v);
      setStatus("answering");
      return;
    }
    setVerdict(v);
    if (!first) record(v, payload, submitMs);
    setStatus("feedback");
  };

  const tryAgain = () => {
    setStatus("answering");
    setVerdict(null);
    requestAnimationFrame(() => code.current?.focus());
  };

  const next = () => {
    if (status === "running") return;
    // revealed and never submitted: recorded as a miss (rated Again)
    let attemptId = first?.id ?? null;
    let ok: boolean | null = first?.ok ?? null;
    if (!first && revealed) {
      const v: Verdict = {
        ok: false,
        kind: "revealed",
        reason: "The answer was revealed.",
      };
      // the recorded attempt's own id (the step's results look it up)
      attemptId = record(
        v,
        answerPayload(),
        Math.round(performance.now() - shownAt),
      );
      ok = false;
    }
    onNext({
      conceptId: concept.id,
      questionId: q.id,
      type: q.type,
      attemptId,
      ok,
      hints,
      revealed,
    });
  };

  const hint = () => {
    if (status === "feedback") return;
    let text: string | null = null;
    switch (q.type) {
      case "write":
      case "fix": {
        const t = nextToken(code.current?.value() ?? "", q.answer ?? "");
        text =
          t === null
            ? "Your code has every token of the standard answer."
            : `next: ${t}`;
        break;
      }
      case "fill": {
        const { fillers } = templateParts(q.template ?? "");
        const k = Math.max(
          0,
          draft.fill.findIndex((f, i) => f.trim() !== fillers[i]!.trim()),
        );
        const t = nextToken(draft.fill[k] ?? "", fillers[k] ?? "");
        text =
          t === null
            ? `blank ${k + 1} looks complete.`
            : `blank ${k + 1}, next: ${t}`;
        break;
      }
      case "parsons": {
        const placed = draft.rows
          .filter((r) => !r.excluded)
          .map((r) => ({ i: r.i, indent: r.indent }));
        const fixed = placeOneLine(placed, standardRows);
        if (fixed) {
          const rest = draft.rows.filter(
            (r) => !fixed.some((f) => f.i === r.i),
          );
          setDraft((d) => ({
            ...d,
            rows: [...fixed.map((f) => ({ ...f, excluded: false })), ...rest],
          }));
          text = "One line moved into place.";
        } else text = "The lines are in place.";
        break;
      }
      case "choice":
      case "pattern": {
        const r = optionToRemove(options, order, removed);
        if (r !== null) {
          setRemoved(new Set([...removed, r]));
          setDraft((d) => ({
            ...d,
            picked: new Set([...d.picked].filter((p) => p !== r)),
          }));
          text = "One wrong option removed.";
        } else text = "Only one wrong option is left.";
        break;
      }
      case "predict":
      case "trace":
        text = answerTypeHint(q.answer ?? "", q.answerKind);
        break;
      case "complexity": {
        const gone = new Set(removedChips);
        for (const [row, opts, right] of [
          ["time", q.timeOptions, q.time],
          ["space", q.spaceOptions, q.space],
        ] as const) {
          const w = opts.find((o) => o !== right && !gone.has(`${row}:${o}`));
          if (w) gone.add(`${row}:${w}`);
        }
        setRemovedChips(gone);
        text = "One wrong chip removed from each row.";
        break;
      }
    }
    setHints((h) => h + 1);
    setHintText(text);
  };

  const reveal = () => {
    setRevealed(true);
    setHintText(null);
  };

  // number keys, Enter, hint and reveal keys, Ctrl+Enter
  const onKeyDown = (e: React.KeyboardEvent) => {
    const combo = comboFromEvent(e.nativeEvent);
    if (combo && combo === bindings.hint) {
      e.preventDefault();
      e.stopPropagation();
      hint();
      return;
    }
    if (combo && combo === bindings.reveal) {
      e.preventDefault();
      e.stopPropagation();
      reveal();
      return;
    }
    if (combo && combo === bindings.submit && status === "answering") {
      e.preventDefault();
      e.stopPropagation();
      void submit();
      return;
    }
    if (typing) return;
    const inText =
      (e.target as HTMLElement).closest("input, textarea, .monaco-editor") !==
      null;
    // Enter after the feedback is Next, unless another button has the focus
    // (try again, type it, save my version: Enter presses that one)
    const onButton =
      (e.target as HTMLElement).tagName === "BUTTON" &&
      e.target !== nextBtn.current;
    if (
      status === "feedback" &&
      e.key === "Enter" &&
      !e.ctrlKey &&
      !e.altKey &&
      !e.shiftKey &&
      !onButton
    ) {
      e.preventDefault();
      next();
      return;
    }
    if (status !== "answering" || inText || e.ctrlKey || e.altKey || e.metaKey)
      return;
    if (
      (q.type === "choice" || q.type === "pattern") &&
      /^Digit[1-9]$/.test(e.code)
    ) {
      const n = Number(e.code.slice(5)) - 1;
      const i = order[n];
      if (i === undefined || removed.has(i)) return;
      e.preventDefault();
      pick(i);
    } else if (q.type === "complexity" && /^Digit[1-9]$/.test(e.code)) {
      const n = Number(e.code.slice(5)) - 1;
      const row = e.shiftKey ? "space" : "time";
      const opts = row === "time" ? q.timeOptions : q.spaceOptions;
      const o = opts[n];
      if (!o || removedChips.has(`${row}:${o}`)) return;
      e.preventDefault();
      set({ cx: { ...draft.cx, [row]: o } });
    } else if (
      e.key === "Enter" &&
      (q.type === "choice" || q.type === "pattern" || q.type === "complexity")
    ) {
      e.preventDefault();
      void submit();
    }
  };

  const pick = (i: number) => {
    const p = new Set(draft.picked);
    if (q.multi) {
      if (p.has(i)) p.delete(i);
      else p.add(i);
    } else {
      p.clear();
      p.add(i);
    }
    set({ picked: p });
  };

  // focus: the panel (choice / pattern / complexity) or the input; Next after feedback
  useEffect(() => {
    if (status === "feedback") nextBtn.current?.focus();
    else if (
      status === "answering" &&
      (q.type === "choice" || q.type === "pattern" || q.type === "complexity")
    )
      panel.current?.focus();
  }, [status, q.type]);

  // S2.3: optional auto-advance after a correct answer
  useEffect(() => {
    if (status !== "feedback" || !autoAdvance || !verdict?.ok || !first) return;
    const t = setTimeout(next, 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per feedback
  }, [status]);

  const busy = status !== "answering";
  const isCode = CODE_TYPES.includes(q.type);
  const hasOptions = q.type === "choice" || q.type === "pattern";
  const shownOptions: ShownOption[] = (hasOptions ? order : []).map((i) => {
    const o = options[i]!;
    return "pattern" in o
      ? {
          i,
          text: patternLabel(o.pattern),
          code: null,
          removed: removed.has(i),
        }
      : { i, text: o.text, code: o.code, removed: removed.has(i) };
  });
  const marks: Record<number, "right" | "wrong" | "missed"> | undefined =
    status === "feedback" &&
    verdict &&
    (q.type === "choice" || q.type === "pattern")
      ? Object.fromEntries(
          options.flatMap((o, i): [number, "right" | "wrong" | "missed"][] =>
            draft.picked.has(i)
              ? [[i, o.correct ? "right" : "wrong"]]
              : o.correct
                ? [[i, "missed"]]
                : [],
          ),
        )
      : undefined;
  // a single pick's why is the verdict's reason already
  const pickedWhys =
    status === "feedback" && hasOptions && q.multi
      ? [...draft.picked]
          .filter((i) => !options[i]!.correct && options[i]!.why)
          .map((i) => ({ i, why: options[i]!.why! }))
      : [];
  const saveMine = () => {
    const unit = q.snippet;
    const value = lastCode.trim();
    if (!value) return;
    updateUser((u) => ({
      ...u,
      myVersions: [
        ...(u.myVersions ?? []).filter(
          (m) => !(m.questionId === q.id && m.code === value),
        ),
        {
          id: crypto.randomUUID(),
          questionId: q.id,
          unitId: unit,
          code: value,
          savedAt: new Date().toISOString(),
        },
      ],
    }));
    setSaved(true);
  };
  const alreadySaved = (myVersions ?? []).some(
    (m) => m.questionId === q.id && m.code === lastCode.trim(),
  );

  return (
    <div
      ref={panel}
      tabIndex={-1}
      onKeyDownCapture={onKeyDown}
      className="space-y-3 outline-none"
      data-testid="question"
      data-question={q.id}
      data-type={q.type}
      data-status={status}
    >
      <div className="flex items-baseline gap-3 text-xs text-sub">
        <span
          className="rounded bg-sub-alt px-2 py-0.5 text-main"
          data-testid="q-type"
        >
          {TYPE_LABELS[q.type]}
        </span>
        <span>{concept.title}</span>
        {phase !== "practice" && <span className="opacity-70">· {phase}</span>}
        <span className="ml-auto opacity-70">
          {bindings.hint} hint · {bindings.reveal} reveal
        </span>
      </div>

      <div className="text-[15px] leading-6 text-text" data-testid="q-prompt">
        {q.type === "fix" && q.symptom ? (
          <>
            <PromptText text={q.prompt ?? DEFAULT_PROMPTS.fix!} />
            <p className="mt-1 text-sub">
              <span className="text-error">symptom:</span>{" "}
              <InlineText text={q.symptom} />
            </p>
          </>
        ) : (
          <PromptText text={q.prompt ?? DEFAULT_PROMPTS[q.type] ?? ""} />
        )}
      </div>

      {q.setup && q.type !== "predict" && q.type !== "trace" && (
        <CodeBlock code={q.setup} testId="q-setup" className="opacity-80" />
      )}
      {(q.type === "predict" ||
        q.type === "trace" ||
        (q.type === "complexity" && q.code)) && (
        <CodeBlock
          code={[q.type !== "complexity" ? q.setup : "", q.code ?? ""]
            .filter(Boolean)
            .join("\n")}
          testId="q-show-code"
        />
      )}
      {q.type === "complexity" && q.approach && (
        <p
          className="rounded bg-sub-alt/40 px-3 py-2 text-sm text-text"
          data-testid="q-approach"
        >
          <InlineText text={q.approach} />
        </p>
      )}

      {(q.type === "write" || q.type === "fix") && (
        <CodeInput
          key={q.id}
          handle={code}
          initial={q.type === "fix" ? (q.buggy ?? "") : ""}
          behavior={settings.behavior}
          appearance={settings.appearance}
          readOnly={busy}
          autoFocus
          onFirstInput={touch}
          onSubmit={() => void submit()}
        />
      )}
      {(q.type === "predict" || q.type === "trace") && (
        <ValueInput
          value={draft.value}
          onChange={(v) => set({ value: v })}
          onSubmit={() => void submit()}
          multiline={q.answerKind === "stdout"}
          disabled={busy}
          autoFocus
        />
      )}
      {q.type === "fill" && q.template && (
        <FillInput
          template={q.template}
          values={draft.fill}
          onChange={(fill) => set({ fill })}
          onSubmit={() => void submit()}
          disabled={busy}
          autoFocus
          badBlank={
            status === "feedback" && typeof verdict?.blank === "number"
              ? verdict.blank
              : null
          }
        />
      )}
      {q.type === "parsons" && (
        <ParsonsInput
          lines={lines}
          rows={draft.rows}
          onChange={(rows) => set({ rows })}
          userIndent={userIndent}
          disabled={busy}
          autoFocus
          wrong={
            new Set(status === "feedback" ? (verdict?.wrongPicked ?? []) : [])
          }
        />
      )}
      {(q.type === "choice" || q.type === "pattern") && (
        <>
          {q.multi && (
            <p className="text-xs text-sub">pick every correct option</p>
          )}
          <OptionsInput
            options={shownOptions}
            picked={draft.picked}
            multi={q.multi}
            onPick={pick}
            disabled={busy}
            {...(marks ? { marks } : {})}
          />
        </>
      )}
      {q.type === "complexity" && (
        <ComplexityInput
          timeOptions={q.timeOptions}
          spaceOptions={q.spaceOptions}
          value={draft.cx}
          onChange={(cx) => set({ cx })}
          disabled={busy}
          removed={removedChips}
        />
      )}

      {hintText && status !== "feedback" && (
        <p className="font-code text-sm text-sub" data-testid="q-hint">
          hint · {hintText}
        </p>
      )}
      {revealed && status !== "feedback" && (
        <div data-testid="q-revealed" className="space-y-1">
          <p className="text-xs text-sub">the answer (revealed: rated Again)</p>
          <StandardAnswer q={q} />
          {!first && (
            <button
              type="button"
              data-testid="q-skip"
              className="text-sm text-sub hover:text-text"
              onClick={next}
            >
              move on without answering →
            </button>
          )}
        </div>
      )}
      {verdict && verdict.kind === "invalid" && status === "answering" && (
        <p className="text-sm text-error" data-testid="q-invalid">
          {verdict.reason}
        </p>
      )}

      {status === "answering" && (
        <div className="flex items-center gap-3 text-sm">
          <button
            type="button"
            data-testid="q-submit"
            className="rounded bg-main px-3 py-1 text-bg hover:opacity-90"
            onClick={() => void submit()}
          >
            submit
          </button>
          <span className="text-xs text-sub">
            {isCode || q.type === "parsons"
              ? "Ctrl+Enter"
              : q.type === "fill"
                ? "Enter or Ctrl+Enter"
                : "Enter"}
          </span>
          {first && (
            <span className="text-xs text-sub">
              trying again (the first answer counted)
            </span>
          )}
        </div>
      )}
      {status === "running" && (
        <p className="text-sm text-sub" data-testid="q-running">
          running…
        </p>
      )}

      {status === "feedback" && verdict && (
        <div
          className="space-y-2 rounded bg-sub-alt/40 p-3"
          data-testid="q-feedback"
          data-ok={verdict.ok}
        >
          <p
            className={verdict.ok ? "text-main" : "text-error"}
            data-testid="q-verdict"
          >
            <span className="mr-2 text-lg">{verdict.ok ? "✓" : "✗"}</span>
            <span data-testid="q-reason">
              <InlineText text={verdict.reason} />
            </span>
          </p>
          {verdict.detail && (
            <pre
              className="overflow-x-auto rounded bg-bg/60 px-2 py-1 font-code text-xs text-sub"
              data-testid="q-detail"
            >
              {verdict.detail}
            </pre>
          )}
          {verdict.stdout && !verdict.ok && (
            <pre
              className="max-h-32 overflow-auto rounded bg-bg/60 px-2 py-1 font-code text-xs text-sub"
              data-testid="q-stdout"
            >
              {verdict.stdout}
            </pre>
          )}
          {pickedWhys.map((w) => (
            <p key={w.i} className="text-sm text-text" data-testid="q-why">
              <span className="text-error">why not:</span>{" "}
              <InlineText text={w.why} />
            </p>
          ))}
          {first && !first.ok && verdict.ok && (
            <p className="text-xs text-sub">
              right this time; the first answer decides the rating.
            </p>
          )}
          <div className="space-y-1">
            <p className="text-xs text-sub">
              {q.type === "write" ||
              q.type === "fix" ||
              q.type === "fill" ||
              q.type === "parsons"
                ? "standard answer"
                : "answer"}
              {verdict.ok && verdict.matchedStandard === false && (
                <span className="ml-2 text-main" data-testid="q-differs">
                  · your version differs
                </span>
              )}
            </p>
            <StandardAnswer q={q} />
          </div>
          <p className="text-sm text-sub" data-testid="q-notes">
            <InlineText text={q.notes ?? concept.notes} />
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1 text-sm">
            <button
              ref={nextBtn}
              type="button"
              data-testid="q-next"
              className="rounded bg-main px-3 py-1 text-bg hover:opacity-90"
              onClick={next}
            >
              {nextLabel} ↵
            </button>
            <button
              type="button"
              data-testid="q-retry"
              className="text-sub hover:text-text"
              onClick={tryAgain}
            >
              try again
            </button>
            {isCode && (
              <button
                type="button"
                data-testid="q-type-it"
                className="text-sub hover:text-text"
                onClick={() => setTyping(true)}
              >
                type it
              </button>
            )}
            {verdict.ok &&
              verdict.matchedStandard === false &&
              (q.type === "write" || q.type === "fix") && (
                <button
                  type="button"
                  data-testid="q-save-mine"
                  className="text-sub hover:text-text disabled:opacity-60"
                  disabled={saved || alreadySaved}
                  onClick={saveMine}
                >
                  {saved || alreadySaved
                    ? "saved as your version"
                    : "save my version"}
                </button>
              )}
          </div>
        </div>
      )}

      {typing && (
        <TypeItOverlay
          concept={concept}
          question={q}
          settings={settings}
          sessionId={sessionId}
          onClose={() => {
            setTyping(false);
            requestAnimationFrame(() => nextBtn.current?.focus());
          }}
        />
      )}
    </div>
  );
}

/** The standard answer of a question, as code or as text. */
export function StandardAnswer({ q }: { q: PublicQuestion }) {
  const options = (q.options ?? []) as (ChoiceOption | PatternOption)[];
  switch (q.type) {
    case "write":
    case "fix":
    case "parsons":
      return <CodeBlock code={q.answer ?? ""} testId="q-standard" />;
    case "fill": {
      const { texts, fillers } = templateParts(q.template ?? "");
      return (
        <CodeBlock
          code={texts.map((t, i) => t + (fillers[i] ?? "")).join("")}
          testId="q-standard"
        />
      );
    }
    case "predict":
    case "trace":
      return <CodeBlock code={q.answer ?? ""} testId="q-standard" />;
    case "choice":
      return (
        <div data-testid="q-standard" className="space-y-1">
          {options
            .filter((o) => o.correct)
            .map((o, i) =>
              "code" in o && o.code ? (
                <CodeBlock key={i} code={o.code} />
              ) : (
                <p key={i} className="text-sm text-text">
                  {"text" in o ? o.text : ""}
                </p>
              ),
            )}
        </div>
      );
    case "pattern":
      return (
        <p className="text-sm text-text" data-testid="q-standard">
          {q.patterns.map(patternLabel).join(" or ")}
        </p>
      );
    case "complexity":
      return (
        <p className="font-code text-sm text-text" data-testid="q-standard">
          time {q.time} · space {q.space}
        </p>
      );
  }
}
