import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { practiceModeOf, type SessionSettings } from "../../content/filters.ts";
import { useContent } from "../../content/store.ts";
import type { IndexedSnippet } from "../../content/types.ts";
import type { AttemptRecord } from "../../data/schema.ts";
import { addAttempt, toggleMark, useData } from "../../data/store.ts";
import type { EditorBehavior } from "../../editor/behavior.ts";
import type { EditorAppearance } from "../../editor/monaco-options.ts";
import type { AttemptResult, SessionConfig } from "../../editor/session.ts";
import type { FadeLevel } from "../../engine/fade.ts";
import { clozeBlanks } from "../../engine/cloze.ts";
import {
  linesLayout,
  rangesLayout,
  recordedPos,
  type LockedLayout,
} from "../../engine/locked.ts";
import { DEFAULT_CLOZE } from "../../content/filters.ts";
import { worstLines } from "../../practice/worst-lines.ts";
import { isClean } from "../../practice/session-runner.ts";
import { requestStart } from "./run-actions.ts";
import { reviewFadeFor } from "../../practice/srs.ts";
import { sinceForget, useCards, useSrEvents, useSrSettings } from "./cards.ts";
import { chunkQuery } from "./run-actions.ts";
import {
  autoFadeLevel,
  masteredLevel,
  type MasteryLevel,
} from "../../practice/mastery.ts";
import { attemptRecord, recallTiming } from "../../practice/record.ts";
import { playClick, playError } from "../../theme/sounds.ts";
import { useUi } from "../app-state.ts";
import { ResultsView } from "./ResultsView.tsx";
import { LiveStats } from "./LiveStats.tsx";
import { useDrillOptions, usePracticeOptions } from "./selection.ts";
import { InlineText, PromptText } from "../components/PromptText.tsx";
import { expectedBeforeTyping } from "../../practice/drill-options.ts";
import { TypingView } from "./TypingView.tsx";
import { AttemptCap } from "./AttemptCap.tsx";

export type AttemptSettings = {
  session: SessionSettings;
  behavior: EditorBehavior;
  editorPresetId: string;
  appearance: EditorAppearance;
  showShape: boolean;
  seed: number;
  /** how the attempt is framed (changing these never restarts it) */
  display: { layout: "monkeytype" | "vscode"; liveStats: boolean };
};

/** A small stable number per snippet, so blanks differ between snippets of one run. */
function seedOf(id: string): number {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h) % 100_000;
}

function startTyping(): void {
  playClick();
  if (!useUi.getState().typing) useUi.setState({ typing: true });
}

function stopTyping(): void {
  if (useUi.getState().typing) useUi.setState({ typing: false });
}

type Finished = {
  record: AttemptRecord;
  previous: AttemptRecord[];
  masteryBefore: MasteryLevel;
  masteryAfter: MasteryLevel;
  saved: "saving" | "saved" | "queued";
  /** "repeat until N clean": the streak with this attempt (P2-2) */
  clean: { streak: number; of: number } | null;
};

type Props = {
  snippet: IndexedSnippet;
  settings: AttemptSettings;
  sessionId: string | null;
  /** remount key of this attempt (changes on restart) */
  attemptKey: string;
  onRecorded: (r: AttemptRecord) => void;
  onNext: () => void;
  nextLabel: string;
  /** P2-6: the recipe run this attempt belongs to */
  recipeRunId?: string;
};

/** One attempt: typing, then its results (§5.2). */
export function AttemptView({
  snippet,
  settings,
  sessionId,
  attemptKey,
  onRecorded,
  onNext,
  nextLabel,
  recipeRunId,
}: Props) {
  const snippets = useContent((s) => s.snippets);
  const api = useContent((s) => s.api);
  const navigate = useNavigate();
  const attempts = useData((s) => s.attempts);
  const user = useData((s) => s.user);
  const [finished, setFinished] = useState<Finished | null>(null);
  const [fadeOverride, setFadeOverride] = useState<FadeLevel | null>(null);
  const [retry, setRetry] = useState(0);

  const mine = useMemo(
    () => attempts.filter((a) => a.snippetId === snippet.id),
    [attempts, snippet.id],
  );
  const options = usePracticeOptions();
  const drillOpts = useDrillOptions();
  const events = useSrEvents();
  const cards = useCards();
  const sr = useSrSettings();
  // P2-5.2 "forget mastery": the lines ladder starts over
  const mastery = masteredLevel(
    sinceForget(mine, events, snippet.id),
    options.mastery,
  );
  const s = settings.session;
  // fixed when the attempt starts (mastery changing on the results screen
  // must not restart it). Auto fade: mastered + 1; a card in review gets the
  // review fade (P2-5.1: lines 3 by default)
  const [auto] = useState(() => {
    if (s.fade !== "auto") return null;
    // D2.5: drills and `recall: true` units are recalled from the first
    // attempt (fade 3, prompt shown); the lines ladder means nothing for
    // a one-line answer
    if (snippet.recall)
      return { style: "lines" as const, level: 3 as FadeLevel };
    const card = cards.card(snippet.id);
    if (card?.state === "review")
      return reviewFadeFor(sr, settings.seed + mine.length);
    return { style: "lines" as const, level: autoFadeLevel(mastery) };
  });
  const fade: FadeLevel = auto ? auto.level : (s.fade as FadeLevel);
  const fadeLevel = fadeOverride ?? fade;
  const mode = practiceModeOf(s);
  const fadeStyle =
    s.fadeStyle ?? (auto && fadeOverride === null ? auto.style : "lines");
  // P2-1.3 blocks: the hidden block rotates with this style's attempts
  // (and with each retry, which doesn't remount this view)
  const [blocksBefore] = useState(
    () => mine.filter((a) => a.fadeStyle === "blocks").length,
  );
  const blockIndex = blocksBefore + retry;
  // P2-2: the chunk is fixed when the attempt starts (the URL's lines, else the worst lines)
  const [chunk] = useState(() =>
    mode === "chunk"
      ? (s.chunk ?? worstLines(snippet, mine, { now: Date.now() }))
      : null,
  );

  // P2-3: the blanks of this attempt (seeded: reproducible from the record)
  const cloze = mode === "cloze" ? (s.cloze ?? DEFAULT_CLOZE) : null;
  const clozeSeed = settings.seed + retry + seedOf(snippet.id);
  const clozeKey = cloze ? JSON.stringify(cloze) : "";
  const showLength = cloze?.showLength;
  const blanks = useMemo(() => {
    const c = clozeKey ? (JSON.parse(clozeKey) as typeof DEFAULT_CLOZE) : null;
    return c
      ? clozeBlanks({
          target: snippet.target,
          strategies: c.strategies,
          density: c.density,
          seed: clozeSeed,
          authored: {
            blanks: snippet.blanks ?? [],
            blankLines: snippet.blankLines ?? [],
          },
          api,
        })
      : null;
  }, [clozeKey, clozeSeed, snippet, api]);
  const layout = useMemo<LockedLayout | null>(() => {
    if (chunk)
      return linesLayout(
        snippet.prefill,
        snippet.target,
        chunk.first,
        chunk.last,
      );
    if (blanks)
      return rangesLayout(snippet.prefill, snippet.target, blanks.gaps);
    return null;
  }, [chunk, blanks, snippet]);

  // a drill's setup is always shown (it is context, never typed)
  const usePrefill = s.prefill || snippet.kind === "drill";
  // question track S2.3: versions you saved from a question on this unit
  // are accepted like the file's own alternatives
  const myVersions = useData((st) => st.user.myVersions);
  const alternatives = useMemo(() => {
    const own = (myVersions ?? [])
      .filter((m) => m.unitId === snippet.id)
      .map((m) => m.code.replace(/\s+$/, ""))
      .filter((c) => c && c !== snippet.target);
    return [...new Set([...(snippet.alternatives ?? []), ...own])];
  }, [myVersions, snippet]);
  const config = useMemo<SessionConfig>(
    () => ({
      snippet: {
        id: snippet.id,
        prefill: snippet.prefill,
        target: snippet.target,
        hash: snippet.hash,
      },
      // D2.1: drills are recalled with autocomplete off (LeetCode-style)
      behavior:
        snippet.kind === "drill" && settings.behavior.suggestions
          ? { ...settings.behavior, suggestions: false }
          : settings.behavior,
      editorPresetId: settings.editorPresetId,
      appearance: settings.appearance,
      usePrefill,
      fadeLevel,
      fadeSeed: settings.seed + retry,
      showShape: settings.showShape,
      idleMs: options.idleSec * 1000,
      hesitationMs: options.hesitationSec * 1000,
      onKey: startTyping,
      ...(settings.behavior.errorSound ? { onError: playError } : {}),
      fadeStyle,
      blockIndex,
      api,
      ...(layout ? { layout } : {}),
      ...(showLength !== undefined ? { cloze: { showLength } } : {}),
      // D2.4: accepted alternatives, and either quote style
      ...(alternatives.length ? { alternatives } : {}),
      quoteSwap: drillOpts.eitherQuotes,
    }),
    [
      snippet,
      settings,
      usePrefill,
      drillOpts.eitherQuotes,
      fadeLevel,
      retry,
      options.idleSec,
      options.hesitationSec,
      fadeStyle,
      blockIndex,
      api,
      layout,
      showLength,
      alternatives,
    ],
  );

  // focus mode ends with the attempt
  useEffect(() => stopTyping, []);

  const onComplete = (r: AttemptResult) => {
    stopTyping();
    const record = attemptRecord(r, {
      sessionId,
      ...(recipeRunId ? { recipeRunId } : {}),
      // D2.5: how long until the first key (and away), for recall-first units
      ...recallTiming(r, snippet.recall),
      ...(chunk
        ? {
            mode: "chunk" as const,
            chunk: { startLine: chunk.first, endLine: chunk.last },
          }
        : {}),
      ...(fadeStyle === "blocks" ? { blockIndex } : {}),
      ...(cloze && layout && blanks
        ? {
            mode: "cloze" as const,
            cloze: {
              density: cloze.density,
              strategies: [...cloze.strategies],
              seed: clozeSeed,
              blanks: (r.gaps ?? []).map((g, k) => ({
                ...recordedPos(layout, layout.gaps[k]!.start),
                answer: g.target,
                firstTry: g.firstTry,
                errors: g.errors,
                hints: g.hints,
              })),
            },
          }
        : {}),
    });
    setFinished({
      record,
      previous: mine,
      masteryBefore: mastery,
      masteryAfter: masteredLevel([...mine, record], options.mastery),
      saved: "saving",
      clean: s.repeatUntilClean
        ? {
            streak: isClean(record)
              ? (useUi.getState().run?.cleanStreak ?? 0) + 1
              : 0,
            of: s.repeatUntilClean,
          }
        : null,
    });
    onRecorded(record);
    void addAttempt(record).then((saved) =>
      setFinished((f) => (f?.record.id === record.id ? { ...f, saved } : f)),
    );
  };

  const again = (level: FadeLevel) => {
    setFinished(null);
    setFadeOverride(level);
    setRetry((n) => n + 1);
  };

  const lines =
    (usePrefill ? snippet.prefill.split("\n").length : 0) +
    Math.max(
      snippet.typedLines,
      ...alternatives.map((a) => a.split("\n").length),
    );
  const heightPx = Math.min(lines + 2, 18) * config.appearance.lineHeight + 24;
  const vscode = settings.display.layout === "vscode";
  const showStats = settings.display.liveStats;
  const showPrompt =
    fadeLevel === 3 ||
    snippet.recall === true ||
    (s.promptPanel && snippet.prompt !== null);
  const expected = expectedBeforeTyping(snippet, drillOpts);

  if (finished) {
    return (
      <ResultsView
        snippet={s.notes === "off" ? { ...snippet, notes: null } : snippet}
        attempt={finished.record}
        previous={finished.previous}
        masteryBefore={finished.masteryBefore}
        masteryAfter={finished.masteryAfter}
        clean={finished.clean}
        saved={finished.saved}
        marks={{
          starred: user.stars.includes(snippet.id),
          flagged: user.flags.includes(snippet.id),
          hidden: user.hidden.includes(snippet.id),
        }}
        related={snippet.related
          .map((id) => snippets.find((x) => x.id === id))
          .filter((x): x is IndexedSnippet => x !== undefined)}
        onPractise={(id) =>
          void navigate(`/?snippet=${encodeURIComponent(id)}`)
        }
        nextLabel={nextLabel}
        actions={{
          retry: () => again(finished.record.fadeLevel as FadeLevel),
          retryNextFade:
            finished.record.fadeLevel < 3
              ? () =>
                  again(Math.min(3, finished.record.fadeLevel + 1) as FadeLevel)
              : null,
          next: onNext,
          toggle: (kind) => toggleMark(kind, snippet.id),
          practiseLines: (first, last) =>
            requestStart(chunkQuery(snippet.id, first, last)),
          worstLines: () => {
            const w = worstLines(
              snippet,
              [...finished.previous, finished.record],
              {
                now: Date.now(),
              },
            );
            requestStart(chunkQuery(snippet.id, w.first, w.last));
          },
        }}
      />
    );
  }

  return (
    <div className="mmt-fade-in" data-testid="attempt">
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <h1 className="text-xl text-text" data-testid="snippet-title">
          {snippet.title}
        </h1>
        <div className="flex gap-2 font-code text-xs text-sub">
          <span>{config.editorPresetId}</span>
          <span>·</span>
          <span data-testid="mode">{config.behavior.mistakeMode}</span>
          <span>·</span>
          <span data-testid="fade-level">
            fade {fadeLevel}
            {s.fade === "auto" && fadeOverride === null ? " (auto)" : ""}
          </span>
        </div>
      </div>
      {showPrompt && (
        <div
          data-testid="prompt-panel"
          className="mb-3 rounded-lg bg-sub-alt p-4 text-sm text-text"
        >
          <PromptText text={snippet.prompt ?? snippet.title} />
          {expected !== null && (
            <p
              className="mt-2 font-code text-xs text-sub"
              data-testid="prompt-expected"
            >
              → {expected}
            </p>
          )}
        </div>
      )}
      {s.notes === "before" && snippet.notes && (
        <p data-testid="notes-before" className="mb-3 text-sm text-sub">
          note: <InlineText text={snippet.notes} />
        </p>
      )}
      {vscode ? null : (
        <div
          className="mb-3 flex h-6 gap-6 font-code text-lg text-main"
          data-testid="live-row"
        >
          {showStats && <LiveStats variant="monkeytype" />}
        </div>
      )}
      {s.attemptCap ? (
        // one clock per attempt: from when this problem is shown
        <AttemptCap key={`${attemptKey}|${retry}`} seconds={s.attemptCap} />
      ) : null}
      <TypingView
        config={config}
        attemptKey={`${attemptKey}|${retry}`}
        heightPx={heightPx}
        onComplete={onComplete}
      />
      {vscode && (
        <div
          data-testid="status-bar"
          className="fixed inset-x-0 bottom-0 z-30 flex h-6 items-center gap-4 bg-main px-3 font-code text-xs text-bg"
        >
          <span>{config.editorPresetId}</span>
          <span>{config.behavior.mistakeMode}</span>
          <span>fade {fadeLevel}</span>
          {showStats && <LiveStats variant="vscode" />}
        </div>
      )}
    </div>
  );
}
