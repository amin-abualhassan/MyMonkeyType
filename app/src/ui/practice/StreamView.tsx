/**
 * Sprints and symbol drills (docs/PLAN_PHASE2.md P2-4): short items back to
 * back in one stream. Each item is typed in the same editor area and the
 * next one comes in as soon as it is complete, with no results in between;
 * the stream ends when its time is up or its items are done, with one end
 * screen for the whole stream.
 *
 * While typing nothing here re-renders per key: the countdown writes its
 * own text, and an item finishing is the only React update.
 */
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";

import type { StreamSize } from "../../content/filters.ts";
import type { AttemptRecord, SprintRecord } from "../../data/schema.ts";
import { addAttempt, updateUser, useData } from "../../data/store.ts";
import type {
  AttemptResult,
  SessionConfig,
  SessionSnippet,
} from "../../editor/session.ts";
import type { FadeLevel } from "../../engine/fade.ts";
import { attemptRecord, fmt } from "../../practice/record.ts";
import {
  previousStreams,
  streamSummary,
  type StreamItemResult,
} from "../../practice/stream.ts";
import { playClick, playError } from "../../theme/sounds.ts";
import { useUi } from "../app-state.ts";
import { useContent } from "../../content/store.ts";
import type { AttemptSettings } from "./AttemptView.tsx";
import { TypingView } from "./TypingView.tsx";
import { PromptText } from "../components/PromptText.tsx";
import { useDrillOptions } from "./selection.ts";

export type StreamItem = {
  key: string;
  title: string;
  prompt: string | null;
  snippetId: string;
  snippet: SessionSnippet;
  drill?: { text: string; source: string };
  /** Phase 2.5: a recall-first unit (fade 3 under auto fade, prompt shown) */
  recall?: boolean;
  /** Phase 2.5: a syntax drill (setup always shown, suggestions off) */
  syntaxDrill?: boolean;
  alternatives?: string[];
};

type Props = {
  mode: "sprint" | "symbol-drill";
  items: readonly StreamItem[];
  size: StreamSize;
  settings: AttemptSettings;
  fadeLevel: FadeLevel;
  /** the setup's fade is "auto": recall-first items are recalled (fade 3, D4.2) */
  fadeAuto?: boolean;
  /** where the items came from (a setup query or preset id), for comparisons */
  source: string;
  sourceLabel: string;
  note: string | null;
  sessionId: string | null;
  recipeRunId?: string;
  /** time already used by this timed step before a resume (recipes) */
  usedMs?: number;
  /**
   * a recipe step's stream keeps one id across a reload, so the items typed
   * before it stay in the stream's results and summary
   */
  streamId?: string;
  /** reports the time used so far while typing (a recipe keeps it) */
  onUsed?: (ms: number) => void;
  /** the stream is over and its summary saved (recipes move on) */
  onDone?: (r: SprintRecord) => void;
  onAgain: () => void;
};

/** Mutable per-stream state, changed from session callbacks (never read to render). */
class StreamRun {
  /** performance.now() of the first key */
  started: number | null = null;
  startedAt = 0;
  /** pause menu: time spent paused doesn't count */
  pausedMs = 0;
  pausedAt: number | null = null;
  results: StreamItemResult[] = [];
  finished = false;
  /** the first key starts the clock */
  key(): void {
    if (this.started !== null) return;
    this.started = performance.now();
    this.startedAt = Date.now();
  }
  add(r: StreamItemResult): StreamItemResult[] {
    this.results = [...this.results, r];
    return this.results;
  }
  /** true the first time only */
  end(): boolean {
    if (this.finished) return false;
    this.finished = true;
    return true;
  }
  pause(now: number): void {
    if (this.started !== null && this.pausedAt === null) this.pausedAt = now;
  }
  resume(now: number): void {
    if (this.pausedAt === null) return;
    this.pausedMs += now - this.pausedAt;
    this.pausedAt = null;
  }
  /** ms of the stream's time used (plus what a resumed stream had used) */
  used(before: number): number {
    if (this.started === null) return before;
    const now = this.pausedAt ?? performance.now();
    return before + now - this.started - this.pausedMs;
  }
  timeUp(seconds: number, before = 0): boolean {
    return this.started !== null && this.used(before) >= seconds * 1000;
  }
}

/** Items of a stream already in history (a recipe step resumed after a reload). */
function earlierItems(streamId: string): StreamItemResult[] {
  const titles = new Map(
    useContent.getState().snippets.map((s) => [s.id, s.title]),
  );
  return useData
    .getState()
    .attempts.filter((a) => a.sprintId === streamId)
    .map((record) => ({
      title: record.drill
        ? "symbol drill"
        : (titles.get(record.snippetId) ?? record.snippetId),
      record,
    }));
}

function startTyping(): void {
  playClick();
  if (!useUi.getState().typing) useUi.setState({ typing: true });
}

/** The countdown or the item count, written straight into the DOM. */
function StreamClock({
  size,
  started,
  done,
  usedMs,
}: {
  size: StreamSize;
  started: StreamRun;
  done: number;
  usedMs: number;
}) {
  const el = useRef<HTMLSpanElement>(null);
  const leftAt = (used: number) =>
    `${Math.ceil(Math.max(0, size.n - used / 1000))}s`;
  useEffect(() => {
    if (size.kind !== "seconds") return;
    const timer = setInterval(() => {
      if (el.current) el.current.textContent = leftAt(started.used(usedMs));
    }, 200);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- leftAt only reads size
  }, [size, started, usedMs]);
  return (
    <span ref={el} data-testid="stream-clock" className="text-main">
      {size.kind === "seconds" ? leftAt(usedMs) : `${done} / ${size.n}`}
    </span>
  );
}

export function StreamView(p: Props) {
  const [streamId] = useState(() => p.streamId ?? crypto.randomUUID());
  const [index, setIndex] = useState(0);
  // the stream's mutable state (changed from editor callbacks, never
  // rendered from): one object for the component's life, so a remount in
  // development (StrictMode) keeps the same clock. A resumed recipe stream
  // starts with the items it had before the reload.
  const [run] = useState(() => {
    const r = new StreamRun();
    if (p.streamId) r.results = earlierItems(p.streamId);
    return r;
  });
  const [results, setResults] = useState<StreamItemResult[]>(() => run.results);
  const [summary, setSummary] = useState<SprintRecord | null>(null);
  // the pause menu stops the clock
  const paused = useUi((s) => s.paused);
  useEffect(() => {
    if (paused) run.pause(performance.now());
    else run.resume(performance.now());
  }, [paused, run]);
  const sprints = useData((s) => s.user.sprints);

  const finish = () => {
    if (!run.end()) return;
    useUi.setState({ typing: false });
    const rec = streamSummary({
      id: streamId,
      mode: p.mode,
      source: p.source,
      sourceLabel: p.sourceLabel,
      size: p.size,
      startedAt: run.startedAt,
      finishedAt: Date.now(),
      items: run.results,
    });
    updateUser((u) => ({ ...u, sprints: [...(u.sprints ?? []), rec] }));
    setSummary(rec);
    p.onDone?.(rec);
  };

  // the clock starts with the first key; a timed stream ends when it runs out
  // fixed at mount: the reports below change the recipe's value as you type
  const [usedBefore] = useState(() => p.usedMs ?? 0);
  const tick = useEffectEvent(() => {
    if (p.size.kind === "seconds" && run.timeUp(p.size.n, usedBefore)) finish();
  });
  useEffect(() => {
    const t = setInterval(tick, 50);
    return () => clearInterval(t);
  }, []);
  // a recipe keeps the time used, so a reload resumes the remaining time
  const report = useEffectEvent(() => {
    if (p.size.kind !== "seconds" || run.started === null || run.finished)
      return;
    p.onUsed?.(Math.round(run.used(usedBefore)));
  });
  useEffect(() => {
    const t = setInterval(report, 3000);
    const away = () => report();
    window.addEventListener("pagehide", away);
    return () => {
      clearInterval(t);
      window.removeEventListener("pagehide", away);
      report();
    };
  }, []);

  const item = p.items[index % Math.max(1, p.items.length)];
  const next = p.items[(index + 1) % Math.max(1, p.items.length)];
  const s = p.settings.session;
  const drillOpts = useDrillOptions();

  // D4.2: a drill keeps its prompt, setup and recall-first fade in a sprint
  const itemFade: FadeLevel = item?.recall && p.fadeAuto ? 3 : p.fadeLevel;
  const config = useMemo<SessionConfig | null>(() => {
    if (!item) return null;
    return {
      snippet: item.snippet,
      behavior:
        item.syntaxDrill && p.settings.behavior.suggestions
          ? { ...p.settings.behavior, suggestions: false }
          : p.settings.behavior,
      editorPresetId: p.settings.editorPresetId,
      appearance: p.settings.appearance,
      usePrefill: s.prefill || item.syntaxDrill === true,
      fadeLevel: itemFade,
      fadeSeed: p.settings.seed + index,
      showShape: p.settings.showShape,
      idleMs: 10_000,
      hesitationMs: 2000,
      fadeStyle: p.mode === "sprint" ? (s.fadeStyle ?? "lines") : "lines",
      onKey: () => {
        run.key();
        startTyping();
      },
      ...(p.settings.behavior.errorSound ? { onError: playError } : {}),
      ...(item.alternatives?.length ? { alternatives: item.alternatives } : {}),
      quoteSwap: drillOpts.eitherQuotes,
    };
  }, [
    item,
    p.settings,
    s.prefill,
    s.fadeStyle,
    itemFade,
    p.mode,
    index,
    run,
    drillOpts.eitherQuotes,
  ]);

  const onComplete = (r: AttemptResult) => {
    if (run.finished || !item) return;
    const record: AttemptRecord = attemptRecord(r, {
      sessionId: p.sessionId,
      mode: p.mode,
      sprintId: streamId,
      ...(item.drill ? { drill: item.drill } : {}),
      ...(p.recipeRunId ? { recipeRunId: p.recipeRunId } : {}),
      ...(item.recall && r.firstKeyMs !== null
        ? { firstKeyMs: r.firstKeyMs }
        : {}),
    });
    void addAttempt(record);
    const res: StreamItemResult = { title: item.title, record };
    const all = run.add(res);
    setResults(all);
    if (p.size.kind === "items" && all.length >= p.size.n) {
      finish();
      return;
    }
    setIndex((i) => i + 1);
  };

  if (summary) {
    const prev = previousStreams(sprints ?? [], summary);
    return (
      <section data-testid="stream-results" className="space-y-5">
        <div className="flex flex-wrap items-end gap-10">
          <div>
            <div className="text-sm text-sub">items</div>
            <div
              className="text-6xl leading-none text-main"
              data-testid="stream-items"
            >
              {summary.items}
            </div>
          </div>
          <div>
            <div className="text-sm text-sub">cpm</div>
            <div
              className="text-6xl leading-none text-main"
              data-testid="stream-cpm"
            >
              {fmt.cpm(summary.cpm)}
            </div>
          </div>
          <div>
            <div className="text-sm text-sub">acc</div>
            <div
              className="text-6xl leading-none text-main"
              data-testid="stream-acc"
            >
              {fmt.pct(summary.accuracy)}
            </div>
          </div>
          <div className="pb-1 text-xs text-sub">
            {p.mode === "sprint" ? "sprint" : "symbol drill"} · {p.sourceLabel}
          </div>
        </div>
        {prev && (
          <p
            className="font-code text-sm text-sub"
            data-testid="stream-compare"
          >
            vs your previous {prev.count} ({p.sourceLabel}):{" "}
            <span className="text-text">
              {fmt.signed(summary.cpm - prev.avgCpm)} cpm
            </span>
            {" · "}
            <span className="text-text">
              {fmt.signed((summary.accuracy - prev.avgAccuracy) * 100)}% acc
            </span>
          </p>
        )}
        <ol className="space-y-1 text-sm" data-testid="stream-list">
          {results.map((r, i) => (
            <li key={i} className="flex gap-3 font-code">
              <span className="w-6 text-sub">{i + 1}.</span>
              <span className="text-text">{r.title}</span>
              <span
                className={r.record.errors.length ? "text-error" : "text-sub"}
              >
                {r.record.errors.length
                  ? `${r.record.errors.length} miss${r.record.errors.length > 1 ? "es" : ""}: ${r.record.errors
                      .map((e: { expected: string }) => e.expected)
                      .join(" ")}`
                  : "clean"}
              </span>
            </li>
          ))}
        </ol>
        <button
          type="button"
          className="rounded px-3 py-1.5 text-sm text-main hover:bg-sub-alt"
          data-testid="stream-again"
          onClick={p.onAgain}
        >
          again →
        </button>
      </section>
    );
  }

  if (!item || !config) {
    return (
      <p className="text-sub" data-testid="stream-empty">
        Nothing to put in this {p.mode === "sprint" ? "sprint" : "drill"}.
      </p>
    );
  }

  const lines = Math.max(
    ...p.items
      .slice(0, 50)
      .map(
        (it) =>
          (s.prefill || it.syntaxDrill
            ? it.snippet.prefill.split("\n").length
            : 0) + it.snippet.target.split("\n").length,
      ),
  );
  const heightPx =
    Math.min(lines + 2, 12) * p.settings.appearance.lineHeight + 24;
  return (
    <div data-testid="stream" data-mode={p.mode}>
      <div className="mb-2 flex items-baseline gap-4 font-code text-sm text-sub">
        <StreamClock
          size={p.size}
          started={run}
          done={results.length}
          usedMs={usedBefore}
        />
        <span data-testid="stream-done">{results.length} done</span>
        <span className="ml-auto truncate" data-testid="stream-next">
          next: {next?.title ?? "—"}
        </span>
      </div>
      {p.note && (
        <p className="mb-2 text-xs text-sub" data-testid="stream-note">
          {p.note}
        </p>
      )}
      <h1 className="mb-2 text-xl text-text" data-testid="stream-title">
        {item.title}
      </h1>
      {(itemFade > 0 || item.recall) && item.prompt && (
        <div
          className="mb-2 rounded-lg bg-sub-alt p-3 text-sm text-text"
          data-testid="stream-prompt"
        >
          <PromptText text={item.prompt} />
        </div>
      )}
      <TypingView
        config={config}
        attemptKey={`${streamId}|${index}`}
        heightPx={heightPx}
        onComplete={onComplete}
      />
    </div>
  );
}
