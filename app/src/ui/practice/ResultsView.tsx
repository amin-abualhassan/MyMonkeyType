import { useState } from "react";
import type { IndexedSnippet } from "../../content/types.ts";
import { useLineSelect } from "../components/LineSelect.ts";
import type { AttemptRecord } from "../../data/schema.ts";
import type { MasteryLevel } from "../../practice/mastery.ts";
import { fmt } from "../../practice/record.ts";
import { AWAY_LOOKUP_MS } from "../../practice/srs.ts";
import { comparison } from "../../practice/stats.ts";
import { Sparkline } from "../components/Sparkline.tsx";
import { normalize } from "../../engine/text.ts";
import { HeatmapCode } from "./HeatmapCode.tsx";
import { openMissBox } from "../app-state.ts";
import {
  CodeBlock,
  InlineText,
  PromptText,
} from "../components/PromptText.tsx";
import { expectedText } from "../../practice/drill-options.ts";

/**
 * What the attempt typed: with prefill off, the signature was typed too; an
 * accepted alternative (D2.4) is its own text.
 */
function typedTarget(
  s: { prefill: string; target: string; alternatives?: string[] },
  a: { usedPrefill: boolean; alt?: number },
): string {
  const answer = (a.alt && s.alternatives?.[a.alt - 1]) || s.target;
  return a.usedPrefill || !s.prefill
    ? answer
    : normalize(`${s.prefill}\n${answer}`);
}

export type ResultsActions = {
  retry: () => void;
  retryNextFade: (() => void) | null;
  next: (() => void) | null;
  toggle: (kind: "stars" | "flags" | "hidden") => void;
  /** P2-2: practise these target lines as a chunk */
  practiseLines?: (first: number, last: number) => void;
  /** P2-2: practise the worst lines (from history and this attempt) */
  worstLines?: () => void;
};

type Props = {
  snippet: IndexedSnippet;
  attempt: AttemptRecord;
  /** this snippet's earlier attempts, oldest first */
  previous: readonly AttemptRecord[];
  masteryBefore: MasteryLevel;
  masteryAfter: MasteryLevel;
  /** "repeat until N clean in a row" (P2-2) */
  clean?: { streak: number; of: number } | null;
  marks: { starred: boolean; flagged: boolean; hidden: boolean };
  related: readonly IndexedSnippet[];
  actions: ResultsActions;
  onPractise: (id: string) => void;
  saved: "saving" | "saved" | "queued";
  nextLabel?: string;
};

const masteryLabel = (m: MasteryLevel) => (m < 0 ? "none" : `fade ${m}`);

function Stat({
  label,
  value,
  testId,
}: {
  label: string;
  value: string;
  testId: string;
}) {
  return (
    <div>
      <div className="text-xs text-sub">{label}</div>
      <div className="text-xl text-text" data-testid={testId}>
        {value}
      </div>
    </div>
  );
}

/** Results after one snippet (§5.2.3). */
export function ResultsView(p: Props) {
  const a = p.attempt;
  const [selecting, setSelecting] = useState(false);
  const select = useLineSelect(selecting);
  // line numbers of the target (with the prefill off, the signature came first)
  const shift =
    a.usedPrefill || !p.snippet.prefill
      ? 0
      : p.snippet.prefill.split("\n").length;
  const picked = select.range
    ? {
        first: Math.max(0, select.range.first - shift),
        last: Math.max(0, select.range.last - shift),
      }
    : null;
  const cmp = comparison(p.previous);
  const history = [...p.previous, a].slice(-20).map((x) => x.cpm);
  const btn =
    "rounded px-3 py-1.5 text-sm text-sub transition-colors hover:bg-sub-alt hover:text-text";
  return (
    <section data-testid="attempt-result" className="space-y-6">
      <div className="flex flex-wrap items-end gap-10">
        <div>
          <div className="text-sm text-sub">cpm</div>
          <div
            className="text-6xl leading-none text-main"
            data-testid="result-cpm"
          >
            {fmt.cpm(a.cpm)}
          </div>
        </div>
        <div>
          <div className="text-sm text-sub">acc</div>
          <div
            className="text-6xl leading-none text-main"
            data-testid="result-acc"
          >
            {fmt.pct(a.accuracy)}
          </div>
        </div>
        <div className="pb-1">
          <Sparkline values={history} label="cpm over recent attempts" />
        </div>
        <div
          className="ml-auto pb-1 text-right text-xs text-sub"
          data-testid="result-status"
        >
          {a.completed ? "complete" : "submitted"} · {p.saved}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 font-code sm:grid-cols-6">
        <Stat label="time" value={fmt.time(a.activeMs)} testId="result-time" />
        <Stat label="wpm" value={fmt.wpm(a.wpm)} testId="result-wpm" />
        <Stat
          label="errors"
          value={String(a.errors.length)}
          testId="result-errors"
        />
        <Stat
          label="hints"
          value={String(a.hints.length)}
          testId="result-hints"
        />
        <Stat label="keys" value={String(a.keystrokes)} testId="result-keys" />
        <Stat label="fade" value={String(a.fadeLevel)} testId="result-fade" />
      </div>

      {cmp && (
        <p className="font-code text-sm text-sub" data-testid="result-compare">
          vs best{" "}
          <span className="text-text">
            {fmt.signed(a.cpm - cmp.bestCpm)} cpm
          </span>
          {" · "}vs average{" "}
          <span className="text-text">
            {fmt.signed(a.cpm - cmp.avgCpm)} cpm
          </span>
          {" · "}accuracy vs average{" "}
          <span className="text-text">
            {fmt.signed((a.accuracy - cmp.avgAccuracy) * 100)}%
          </span>
        </p>
      )}

      {p.masteryAfter !== p.masteryBefore && (
        <p data-testid="mastery-change" className="text-sm text-main">
          mastery: {masteryLabel(p.masteryBefore)} →{" "}
          {masteryLabel(p.masteryAfter)}
        </p>
      )}

      {a.cloze && (
        <section data-testid="cloze-results" className="space-y-2">
          <p className="text-sm text-sub">
            blanks{" "}
            <span className="text-text" data-testid="cloze-correct">
              {
                a.cloze.blanks.filter((b) => b.errors === 0 && b.hints === 0)
                  .length
              }
            </span>
            {" / "}
            <span className="text-text" data-testid="cloze-total">
              {a.cloze.blanks.length}
            </span>{" "}
            right on the first try · {a.cloze.density} density
          </p>
          <ol className="space-y-1 font-code text-sm">
            {a.cloze.blanks.map((b, i) => {
              const ok = b.errors === 0 && b.hints === 0;
              return (
                <li key={i} data-testid="cloze-blank" className="flex gap-3">
                  <span className="w-14 text-sub">l{b.line + 1}</span>
                  <span className={ok ? "text-main" : "text-error"}>
                    {ok ? "✓" : "✗"}
                  </span>
                  <span className="text-text">{b.answer}</span>
                  {!ok && (
                    <span className="text-sub">
                      first try:{" "}
                      <span className="text-error">
                        {b.firstTry || "(empty)"}
                      </span>
                      {b.hints > 0
                        ? ` · ${b.hints} hint${b.hints > 1 ? "s" : ""}`
                        : ""}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}
      {p.clean && (
        <p className="text-sm text-sub" data-testid="result-clean">
          clean in a row: {p.clean.streak} / {p.clean.of}
        </p>
      )}
      {a.chunk && (
        <p className="text-sm text-sub" data-testid="result-chunk">
          chunk: lines {a.chunk.startLine + 1}–{a.chunk.endLine + 1}
        </p>
      )}
      {selecting && (
        <p className="text-sm text-sub" data-testid="select-hint">
          drag over the lines to practise, then{" "}
          <button
            type="button"
            className="text-main hover:underline disabled:text-sub"
            disabled={!picked}
            data-testid="btn-practise-selection"
            onClick={() =>
              picked && p.actions.practiseLines?.(picked.first, picked.last)
            }
          >
            {picked
              ? `practise lines ${picked.first + 1}–${picked.last + 1}`
              : "practise selection"}
          </button>
        </p>
      )}
      <HeatmapCode
        target={typedTarget(p.snippet, a)}
        attempt={a}
        lineProps={select.lineProps}
        dim={
          a.chunk
            ? {
                first: a.chunk.startLine + shift,
                last: a.chunk.endLine + shift,
              }
            : null
        }
      />

      <div className="space-y-2 text-sm">
        {a.revealed && (
          <p className="text-error" data-testid="result-revealed">
            answer revealed: rated Again, not a clean recall
          </p>
        )}
        {(a.awayMs ?? 0) > AWAY_LOOKUP_MS && (
          <p className="text-error" data-testid="result-away">
            {Math.round((a.awayMs ?? 0) / 1000)} s in another window: rated
            Again, not a clean recall
          </p>
        )}
        {(p.snippet.alternatives?.length ?? 0) > 0 && (
          <section data-testid="result-forms" className="space-y-1">
            <p className="text-sub">
              accepted answers (you typed{" "}
              <span data-testid="result-form" className="text-text">
                {a.alt ? `alternative ${a.alt}` : "the main one"}
              </span>
              )
            </p>
            {[p.snippet.target, ...(p.snippet.alternatives ?? [])].map(
              (form, i) => (
                <div
                  key={i}
                  className={(a.alt ?? 0) === i ? "" : "opacity-60"}
                  data-testid="result-form-code"
                >
                  <CodeBlock code={form} />
                </div>
              ),
            )}
          </section>
        )}
        {expectedText(p.snippet) !== null && (
          <p data-testid="result-expected" className="font-code">
            <span className="text-sub">→ </span>
            {expectedText(p.snippet)}
          </p>
        )}
        {p.snippet.prompt && (
          <div data-testid="result-prompt">
            <span className="text-sub">task </span>
            <PromptText text={p.snippet.prompt} />
          </div>
        )}
        {p.snippet.complexity && (
          <p data-testid="result-complexity">
            <span className="text-sub">complexity </span>
            <span className="font-code">
              time {p.snippet.complexity.time} · space{" "}
              {p.snippet.complexity.space}
            </span>
          </p>
        )}
        {p.snippet.notes && (
          <p data-testid="result-notes">
            <span className="text-sub">note </span>
            <InlineText text={p.snippet.notes} />
          </p>
        )}
        {p.related.length > 0 && (
          <p>
            <span className="text-sub">related </span>
            {p.related.map((r, i) => (
              <span key={r.id}>
                {i > 0 && ", "}
                <button
                  type="button"
                  className="text-main hover:underline"
                  onClick={() => p.onPractise(r.id)}
                >
                  {r.title}
                </button>
              </span>
            ))}
          </p>
        )}
      </div>

      <div
        className="flex flex-wrap gap-2"
        role="toolbar"
        aria-label="result actions"
      >
        <button
          type="button"
          className={btn}
          onClick={p.actions.retry}
          data-testid="btn-retry"
        >
          again
        </button>
        {p.actions.retryNextFade && (
          <button
            type="button"
            className={btn}
            onClick={p.actions.retryNextFade}
            data-testid="btn-retry-next"
          >
            again at fade {Math.min(3, a.fadeLevel + 1)}
          </button>
        )}
        <button
          type="button"
          className={btn}
          onClick={() => p.actions.toggle("stars")}
          data-testid="btn-star"
        >
          {p.marks.starred ? "★ starred" : "☆ star"}
        </button>
        <button
          type="button"
          className={btn}
          onClick={() => p.actions.toggle("flags")}
          data-testid="btn-flag"
        >
          {p.marks.flagged ? "⚑ flagged" : "⚐ flag hard"}
        </button>
        <button
          type="button"
          className={btn}
          onClick={() => p.actions.toggle("hidden")}
          data-testid="btn-hide"
        >
          {p.marks.hidden ? "hidden" : "hide"}
        </button>
        {p.actions.worstLines && (
          <button
            type="button"
            className={btn}
            onClick={p.actions.worstLines}
            data-testid="btn-worst-lines"
          >
            practise worst lines
          </button>
        )}
        {p.actions.practiseLines && (
          <button
            type="button"
            className={btn}
            onClick={() => setSelecting((v) => !v)}
            data-testid="btn-select-lines"
          >
            {selecting ? "cancel selection" : "select lines…"}
          </button>
        )}
        <button
          type="button"
          className={btn}
          onClick={() => openMissBox(p.snippet.id)}
          data-testid="btn-note-miss"
          title="what did you have to look up? (becomes a drill)"
        >
          note a miss
        </button>
        {p.actions.next && (
          <button
            type="button"
            className={`${btn} text-main`}
            onClick={p.actions.next}
            data-testid="btn-next"
          >
            {p.nextLabel ?? "next"} →
          </button>
        )}
      </div>
    </section>
  );
}
