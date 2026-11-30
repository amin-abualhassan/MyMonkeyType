/**
 * Answer inputs of the question track (S4), keyboard-first: value input
 * (predict, trace), options (choice, pattern), complexity chips, fill blanks.
 * The parsons list and the code editor have their own files.
 */
import { useEffect, useMemo, useRef } from "react";
import { templateParts } from "../../content/question-types.ts";
import { useHighlighted } from "../components/PromptText.tsx";

const box =
  "rounded bg-sub-alt/60 font-code text-[14px] leading-6 text-text outline-none focus:ring-1 focus:ring-main";

/** A line of Python with the look's syntax colours. */
export function CodeLine({ code }: { code: string }) {
  const [line] = useHighlighted(code);
  return (
    <span className="font-code whitespace-pre">
      {(line ?? [{ text: code, type: "", style: {} }]).map((t, j) => (
        <span key={j} style={t.style}>
          {t.text}
        </span>
      ))}
    </span>
  );
}

/**
 * Predict / trace (S4): a single-line monospace input with Python syntax
 * colours (the coloured text sits under a transparent input); Enter submits.
 * For printed text (`answer_kind: stdout`) a few lines: Shift+Enter adds one.
 */
export function ValueInput({
  value,
  onChange,
  onSubmit,
  multiline,
  disabled,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  multiline: boolean;
  disabled: boolean;
  autoFocus: boolean;
}) {
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      onSubmit();
    }
  };
  if (multiline)
    return (
      <textarea
        ref={ref}
        data-testid="q-value"
        className={`${box} block w-full resize-none px-3 py-2`}
        rows={Math.min(8, Math.max(3, value.split("\n").length + 1))}
        value={value}
        disabled={disabled}
        spellCheck={false}
        placeholder="what it prints (Shift+Enter for a new line)"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKey}
      />
    );
  return (
    <div className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden px-3 py-2 font-code text-[14px] leading-6"
      >
        <CodeLine code={value} />
      </div>
      <input
        ref={ref}
        data-testid="q-value"
        className={`${box} relative block w-full bg-transparent px-3 py-2 text-transparent caret-[var(--caret,var(--main))] selection:bg-main/30`}
        style={{ color: "transparent" }}
        value={value}
        disabled={disabled}
        spellCheck={false}
        autoComplete="off"
        placeholder="type a Python value (strings in quotes)"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKey}
      />
    </div>
  );
}

export type ShownOption = {
  /** canonical index (what is sent) */
  i: number;
  text: string | null;
  code: string | null;
  removed: boolean;
};

/** Choice / pattern (S4): numbered options; number keys pick (toggle in multi-select). */
export function OptionsInput({
  options,
  picked,
  multi,
  onPick,
  disabled,
  marks,
}: {
  options: readonly ShownOption[];
  picked: ReadonlySet<number>;
  multi: boolean;
  onPick: (i: number) => void;
  disabled: boolean;
  /** after a submission: right / wrong per canonical index */
  marks?: Readonly<Record<number, "right" | "wrong" | "missed">>;
}) {
  return (
    <ol
      className="space-y-1.5"
      data-testid="q-options"
      role={multi ? "group" : "radiogroup"}
    >
      {options.map((o, n) => {
        const on = picked.has(o.i);
        const mark = marks?.[o.i];
        return (
          <li key={o.i}>
            <button
              type="button"
              role={multi ? "checkbox" : "radio"}
              aria-checked={on}
              data-testid={`q-option-${n + 1}`}
              data-option={o.i}
              disabled={disabled || o.removed}
              onClick={() => onPick(o.i)}
              className={[
                "flex w-full items-baseline gap-3 rounded px-3 py-2 text-left transition-colors",
                o.removed ? "opacity-30 line-through" : "",
                on
                  ? "bg-main/15 ring-1 ring-main"
                  : "bg-sub-alt/60 hover:bg-sub-alt",
                mark === "right" ? "ring-1 ring-[color:var(--main)]" : "",
                mark === "wrong" ? "ring-1 ring-[color:var(--error)]" : "",
                mark === "missed"
                  ? "ring-1 ring-dashed ring-[color:var(--main)]"
                  : "",
              ].join(" ")}
            >
              <span className="w-4 shrink-0 font-code text-xs text-sub">
                {n + 1}
              </span>
              <span
                className={
                  o.code !== null
                    ? "font-code text-[14px]"
                    : "text-sm text-text"
                }
              >
                {o.code !== null ? <CodeLine code={o.code} /> : o.text}
              </span>
              {mark === "right" && <span className="ml-auto text-main">✓</span>}
              {mark === "wrong" && (
                <span className="ml-auto text-error">✗</span>
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** Complexity (S4): a row of chips for time and one for space; 1–9 and Shift+1–9. */
export function ComplexityInput({
  timeOptions,
  spaceOptions,
  value,
  onChange,
  disabled,
  removed,
}: {
  timeOptions: readonly string[];
  spaceOptions: readonly string[];
  value: { time: string | null; space: string | null };
  onChange: (v: { time: string | null; space: string | null }) => void;
  disabled: boolean;
  removed: ReadonlySet<string>;
}) {
  const row = (
    label: "time" | "space",
    opts: readonly string[],
    keyHint: string,
  ) => (
    <div
      className="flex flex-wrap items-center gap-1.5"
      data-testid={`q-${label}`}
    >
      <span className="w-14 text-xs text-sub">{label}</span>
      {opts.map((o, n) => {
        const gone = removed.has(`${label}:${o}`);
        const on = value[label] === o;
        return (
          <button
            key={o}
            type="button"
            data-testid={`q-${label}-${n + 1}`}
            aria-pressed={on}
            disabled={disabled || gone}
            title={`${keyHint}${n + 1}`}
            onClick={() => onChange({ ...value, [label]: o })}
            className={[
              "rounded px-2 py-1 font-code text-[13px]",
              gone ? "opacity-30 line-through" : "",
              on
                ? "bg-main text-bg"
                : "bg-sub-alt/60 text-text hover:bg-sub-alt",
            ].join(" ")}
          >
            <span className="mr-1 text-[10px] opacity-60">{n + 1}</span>
            {o}
          </button>
        );
      })}
    </div>
  );
  return (
    <div className="space-y-2">
      {row("time", timeOptions, "")}
      {row("space", spaceOptions, "Shift+")}
    </div>
  );
}

/**
 * Fill (S4): the template locked, each blank an input in place (single-line
 * blanks); Tab / Shift+Tab move between blanks, Ctrl+Enter submits.
 */
export function FillInput({
  template,
  values,
  onChange,
  onSubmit,
  disabled,
  autoFocus,
  badBlank,
}: {
  template: string;
  values: readonly string[];
  onChange: (values: string[]) => void;
  onSubmit: () => void;
  disabled: boolean;
  autoFocus: boolean;
  badBlank: number | null;
}) {
  const { texts, fillers } = useMemo(() => templateParts(template), [template]);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);
  // the template with every blank's place as a marker, split into lines
  const pieces = useMemo(() => {
    const out: (
      | { kind: "text"; text: string }
      | { kind: "blank"; n: number }
      | { kind: "br" }
    )[] = [];
    texts.forEach((t, k) => {
      t.split("\n").forEach((seg, j) => {
        if (j > 0) out.push({ kind: "br" });
        if (seg) out.push({ kind: "text", text: seg });
      });
      if (k < fillers.length) out.push({ kind: "blank", n: k });
    });
    return out;
  }, [texts, fillers]);
  const move = (from: number, by: number) => {
    const to = Math.max(0, Math.min(fillers.length - 1, from + by));
    refs.current[to]?.focus();
  };
  return (
    <pre
      className="overflow-x-auto rounded bg-bg/70 px-3 py-2 font-code text-[14px] leading-7"
      data-testid="q-fill"
    >
      {pieces.map((p, k) =>
        p.kind === "br" ? (
          <br key={k} />
        ) : p.kind === "text" ? (
          <CodeLine key={k} code={p.text} />
        ) : (
          <input
            key={k}
            ref={(el) => {
              refs.current[p.n] = el;
            }}
            data-testid={`q-blank-${p.n + 1}`}
            className={`mx-0.5 rounded bg-sub-alt px-1 font-code text-[14px] text-text outline-none focus:ring-1 focus:ring-main ${
              badBlank === p.n ? "ring-1 ring-[color:var(--error)]" : ""
            }`}
            style={{
              width: `${Math.max(4, (values[p.n] ?? "").length + 2, Math.min(24, fillers[p.n]!.length + 1))}ch`,
            }}
            value={values[p.n] ?? ""}
            disabled={disabled}
            spellCheck={false}
            autoComplete="off"
            onChange={(e) => {
              const next = [...values];
              next[p.n] = e.target.value;
              onChange(next);
            }}
            onKeyDown={(e) => {
              if (e.key === "Tab") {
                e.preventDefault();
                move(p.n, e.shiftKey ? -1 : 1);
              } else if (e.key === "Enter") {
                e.preventDefault();
                onSubmit();
              }
            }}
          />
        ),
      )}
    </pre>
  );
}
