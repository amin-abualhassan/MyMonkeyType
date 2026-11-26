import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import type { SessionSettings } from "../../content/filters.ts";
import { useContent } from "../../content/store.ts";
import type { IndexedSnippet } from "../../content/types.ts";
import type { AttemptRecord } from "../../data/schema.ts";
import { addAttempt, toggleMark, useData } from "../../data/store.ts";
import type { EditorBehavior } from "../../editor/behavior.ts";
import type { EditorAppearance } from "../../editor/monaco-options.ts";
import type {
  AttemptResult,
  LiveState,
  SessionConfig,
} from "../../editor/session.ts";
import type { FadeLevel } from "../../engine/fade.ts";
import {
  autoFadeLevel,
  masteredLevel,
  type MasteryLevel,
} from "../../practice/mastery.ts";
import { attemptRecord, fmt } from "../../practice/record.ts";
import { playClick, playError } from "../../theme/sounds.ts";
import { useUi } from "../app-state.ts";
import { ResultsView } from "./ResultsView.tsx";
import { TypingView } from "./TypingView.tsx";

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
}: Props) {
  const snippets = useContent((s) => s.snippets);
  const navigate = useNavigate();
  const attempts = useData((s) => s.attempts);
  const user = useData((s) => s.user);
  const [live, setLive] = useState<LiveState | null>(null);
  const [finished, setFinished] = useState<Finished | null>(null);
  const [fadeOverride, setFadeOverride] = useState<FadeLevel | null>(null);
  const [retry, setRetry] = useState(0);

  const mine = useMemo(
    () => attempts.filter((a) => a.snippetId === snippet.id),
    [attempts, snippet.id],
  );
  const mastery = masteredLevel(mine);
  const s = settings.session;
  // fixed when the attempt starts (mastery changing on the results screen must not restart it)
  const [fade] = useState<FadeLevel>(() =>
    s.fade === "auto" ? autoFadeLevel(mastery) : s.fade,
  );
  const fadeLevel = fadeOverride ?? fade;

  const config = useMemo<SessionConfig>(
    () => ({
      snippet: {
        id: snippet.id,
        prefill: snippet.prefill,
        target: snippet.target,
        hash: snippet.hash,
      },
      behavior: settings.behavior,
      editorPresetId: settings.editorPresetId,
      appearance: settings.appearance,
      usePrefill: s.prefill,
      fadeLevel,
      fadeSeed: settings.seed + retry,
      showShape: settings.showShape,
      idleMs: 10_000,
      hesitationMs: 2_000,
      onKey: startTyping,
      ...(settings.behavior.errorSound ? { onError: playError } : {}),
    }),
    [snippet, settings, s.prefill, fadeLevel, retry],
  );

  // focus mode ends with the attempt
  useEffect(() => stopTyping, []);

  const onComplete = (r: AttemptResult) => {
    stopTyping();
    const record = attemptRecord(r, { sessionId });
    setFinished({
      record,
      previous: mine,
      masteryBefore: mastery,
      masteryAfter: masteredLevel([...mine, record]),
      saved: "saving",
    });
    onRecorded(record);
    void addAttempt(record).then((saved) =>
      setFinished((f) => (f?.record.id === record.id ? { ...f, saved } : f)),
    );
  };

  const again = (level: FadeLevel) => {
    setFinished(null);
    setLive(null);
    setFadeOverride(level);
    setRetry((n) => n + 1);
  };

  const lines =
    (s.prefill ? snippet.prefill.split("\n").length : 0) + snippet.typedLines;
  const heightPx = Math.min(lines + 2, 18) * config.appearance.lineHeight + 24;
  const vscode = settings.display.layout === "vscode";
  const showStats =
    settings.display.liveStats && live !== null && live.status !== "ready";
  const showPrompt =
    fadeLevel === 3 || (s.promptPanel && snippet.prompt !== null);

  if (finished) {
    return (
      <ResultsView
        snippet={s.notes === "off" ? { ...snippet, notes: null } : snippet}
        attempt={finished.record}
        previous={finished.previous}
        masteryBefore={finished.masteryBefore}
        masteryAfter={finished.masteryAfter}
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
        }}
      />
    );
  }

  return (
    <>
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
        <p
          data-testid="prompt-panel"
          className="mb-3 rounded-lg bg-sub-alt p-4 text-sm text-text"
        >
          {snippet.prompt ?? snippet.title}
        </p>
      )}
      {s.notes === "before" && snippet.notes && (
        <p data-testid="notes-before" className="mb-3 text-sm text-sub">
          note: {snippet.notes}
        </p>
      )}
      {vscode ? null : (
        <div
          className="mb-3 flex h-6 gap-6 font-code text-lg text-main"
          data-testid="live-stats"
        >
          {showStats && (
            <>
              <span data-testid="live-time">{fmt.time(live.elapsedMs)}</span>
              <span>{fmt.cpm(live.cpm)} cpm</span>
              <span>{fmt.pct(live.accuracy)} acc</span>
              <span>{fmt.pct(live.progress)}</span>
            </>
          )}
        </div>
      )}
      <TypingView
        config={config}
        attemptKey={`${attemptKey}|${retry}`}
        heightPx={heightPx}
        onLive={setLive}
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
          {showStats && (
            <span className="ml-auto flex gap-4" data-testid="live-stats">
              <span data-testid="live-time">{fmt.time(live.elapsedMs)}</span>
              <span>{fmt.cpm(live.cpm)} cpm</span>
              <span>{fmt.pct(live.accuracy)} acc</span>
              <span>{fmt.pct(live.progress)} done</span>
            </span>
          )}
        </div>
      )}
    </>
  );
}
