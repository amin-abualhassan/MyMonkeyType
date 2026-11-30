/**
 * Parsons (S4): a keyboard-operable list of lines. ↑/↓ move the focus,
 * Alt+↑/↓ move the focused line, Tab / Shift+Tab indent it (when the
 * indentation is yours), `x` excludes it (a distractor); drag and drop work
 * too. Ctrl+Enter submits (handled by the question).
 */
import { useEffect, useRef, useState } from "react";
import type { ParsonsLine } from "../../content/question-types.ts";
import { CodeLine } from "./inputs.tsx";

export type ParsonsRow = { i: number; indent: number; excluded: boolean };

export function ParsonsInput({
  lines,
  rows,
  onChange,
  userIndent,
  disabled,
  autoFocus,
  wrong,
}: {
  lines: readonly ParsonsLine[];
  rows: readonly ParsonsRow[];
  onChange: (rows: ParsonsRow[]) => void;
  userIndent: boolean;
  disabled: boolean;
  autoFocus: boolean;
  /** canonical indexes of placed distractors, after a submission */
  wrong: ReadonlySet<number>;
}) {
  const [focus, setFocus] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const refs = useRef<(HTMLLIElement | null)[]>([]);
  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);
  const focusRow = (k: number) => {
    const to = Math.max(0, Math.min(rows.length - 1, k));
    setFocus(to);
    refs.current[to]?.focus();
  };
  const moveRow = (from: number, to: number) => {
    if (to < 0 || to >= rows.length || from === to) return;
    const next = [...rows];
    const [r] = next.splice(from, 1);
    next.splice(to, 0, r!);
    onChange(next);
    requestAnimationFrame(() => focusRow(to));
  };
  const update = (k: number, change: Partial<ParsonsRow>) => {
    const next = rows.map((r, j) => (j === k ? { ...r, ...change } : r));
    onChange(next);
  };
  const onKey = (k: number) => (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const by = e.key === "ArrowUp" ? -1 : 1;
      if (e.altKey) moveRow(k, k + by);
      else focusRow(k + by);
    } else if (e.key === "Tab" && userIndent && !e.ctrlKey) {
      e.preventDefault();
      const r = rows[k]!;
      update(k, {
        indent: Math.max(0, Math.min(8, r.indent + (e.shiftKey ? -1 : 1))),
      });
    } else if ((e.key === "x" || e.key === "X") && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      update(k, { excluded: !rows[k]!.excluded });
    }
  };
  return (
    <div>
      <ol
        className="space-y-1"
        data-testid="q-parsons"
        aria-label="lines to arrange"
      >
        {rows.map((r, k) => {
          const line = lines[r.i]!;
          return (
            <li
              key={r.i}
              ref={(el) => {
                refs.current[k] = el;
              }}
              tabIndex={focus === k ? 0 : -1}
              data-testid={`q-line-${k + 1}`}
              data-line={r.i}
              data-indent={r.indent}
              data-excluded={r.excluded || undefined}
              draggable={!disabled}
              onFocus={() => setFocus(k)}
              onKeyDown={onKey(k)}
              onDragStart={() => setDrag(k)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (drag !== null) moveRow(drag, k);
                setDrag(null);
              }}
              className={[
                "flex cursor-grab items-center gap-2 rounded px-2 py-1 font-code text-[14px] outline-none focus:ring-1 focus:ring-main",
                r.excluded
                  ? "bg-transparent opacity-40 line-through"
                  : "bg-sub-alt/60",
                wrong.has(r.i) ? "ring-1 ring-[color:var(--error)]" : "",
              ].join(" ")}
            >
              <span className="w-4 shrink-0 text-right text-[10px] text-sub">
                {k + 1}
              </span>
              <span
                style={{ paddingLeft: `${r.indent * 4}ch` }}
                className="whitespace-pre"
              >
                <CodeLine code={line.code} />
              </span>
              {!disabled && (
                <button
                  type="button"
                  tabIndex={-1}
                  className="ml-auto text-xs text-sub hover:text-text"
                  title="exclude (x)"
                  onClick={() => update(k, { excluded: !r.excluded })}
                >
                  {r.excluded ? "include" : "exclude"}
                </button>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-1 text-[11px] text-sub">
        ↑/↓ focus · Alt+↑/↓ move{userIndent ? " · Tab / Shift+Tab indent" : ""}{" "}
        · x exclude · Ctrl+Enter submit
      </p>
    </div>
  );
}
