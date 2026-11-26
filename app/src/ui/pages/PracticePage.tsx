import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { useContent } from "../../content/store.ts";
import type { AttemptRecord } from "../../data/schema.ts";
import { addAttempt, toggleMark, useData } from "../../data/store.ts";
import { builtinEditorPreset } from "../../editor/behavior.ts";
import { DEFAULT_APPEARANCE } from "../../editor/monaco-options.ts";
import type {
  AttemptResult,
  LiveState,
  SessionConfig,
} from "../../editor/session.ts";
import { applyMonacoTheme } from "../../editor/theme.ts";
import type { FadeLevel } from "../../engine/fade.ts";
import {
  autoFadeLevel,
  masteredLevel,
  type MasteryLevel,
} from "../../practice/mastery.ts";
import { attemptRecord, fmt } from "../../practice/record.ts";
import { DEFAULT_PALETTE, getPalette } from "../../theme/palette.ts";
import { readPracticeParams } from "../practice/practice-params.ts";
import { ResultsView } from "../practice/ResultsView.tsx";
import { TypingView } from "../practice/TypingView.tsx";

applyMonacoTheme(getPalette(DEFAULT_PALETTE)!);

type Finished = {
  record: AttemptRecord;
  previous: AttemptRecord[];
  masteryBefore: MasteryLevel;
  masteryAfter: MasteryLevel;
  saved: "saving" | "saved" | "queued";
};

export function PracticePage() {
  const [search, setSearch] = useSearchParams();
  const params = useMemo(() => readPracticeParams(search), [search]);
  const snippets = useContent((s) => s.snippets);
  const attempts = useData((s) => s.attempts);
  const user = useData((s) => s.user);
  // auto fade needs the history: no attempt starts before it has loaded
  const loaded = useData((s) => s.loaded);
  const snippet =
    snippets.find((s) => s.id === params.snippetId) ?? snippets[0];
  const [attempt, setAttempt] = useState(0);
  const [fadeOverride, setFadeOverride] = useState<FadeLevel | null>(null);
  const [live, setLive] = useState<LiveState | null>(null);
  const [finished, setFinished] = useState<Finished | null>(null);

  const mine = useMemo(
    () => (snippet ? attempts.filter((a) => a.snippetId === snippet.id) : []),
    [attempts, snippet],
  );
  const mastery = masteredLevel(mine);
  const fade: FadeLevel =
    fadeOverride ??
    (params.fade === "auto" ? autoFadeLevel(mastery) : params.fade);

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
      fadeLevel: fade,
      fadeSeed: params.seed + attempt,
      showShape: params.shape,
      idleMs: 10_000,
      hesitationMs: 2_000,
    };
    // the fade level is fixed when an attempt starts: mastery changing on the
    // results screen must not rebuild the running config
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snippet, params, attempt, fadeOverride, loaded]);

  if (!snippet || !config) {
    return (
      <section data-testid="page-practice" className="py-10 text-sub">
        No snippets yet: add files under content/.
      </section>
    );
  }

  const restart = (nextFade: FadeLevel | null = null) => {
    setFinished(null);
    setLive(null);
    setFadeOverride(nextFade);
    setAttempt((n) => n + 1);
  };

  const onComplete = (r: AttemptResult) => {
    const record = attemptRecord(r);
    const masteryAfter = masteredLevel([...mine, record]);
    setFinished({
      record,
      previous: mine,
      masteryBefore: mastery,
      masteryAfter,
      saved: "saving",
    });
    void addAttempt(record).then((saved) =>
      setFinished((f) => (f?.record.id === record.id ? { ...f, saved } : f)),
    );
  };

  const practise = (id: string) => {
    const next = new URLSearchParams(search);
    next.set("snippet", id);
    setSearch(next);
    restart();
  };
  const ordered = snippets.filter(
    (s) => !user.hidden.includes(s.id) || s.id === snippet.id,
  );
  const nextSnippet =
    ordered[
      (ordered.findIndex((s) => s.id === snippet.id) + 1) % ordered.length
    ];

  const lines =
    (config.usePrefill ? snippet.prefill.split("\n").length : 0) +
    snippet.typedLines;
  const heightPx = Math.min(lines + 2, 18) * config.appearance.lineHeight + 24;
  const attemptKey = `${snippet.id}|${snippet.hash}|${search.toString()}|${attempt}`;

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
          <span data-testid="fade-level">
            fade {config.fadeLevel}
            {params.fade === "auto" && fadeOverride === null ? " (auto)" : ""}
          </span>
        </div>
      </div>

      {finished ? (
        <ResultsView
          snippet={snippet}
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
            .map((id) => snippets.find((s) => s.id === id))
            .filter((s): s is NonNullable<typeof s> => s !== undefined)}
          onPractise={practise}
          actions={{
            retry: () => restart(finished.record.fadeLevel as FadeLevel),
            retryNextFade:
              finished.record.fadeLevel < 3
                ? () =>
                    restart(
                      Math.min(3, finished.record.fadeLevel + 1) as FadeLevel,
                    )
                : null,
            next:
              nextSnippet && nextSnippet.id !== snippet.id
                ? () => practise(nextSnippet.id)
                : null,
            toggle: (kind) => toggleMark(kind, snippet.id),
          }}
        />
      ) : (
        <>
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
                <span data-testid="live-time">{fmt.time(live.elapsedMs)}</span>
                <span>{fmt.cpm(live.cpm)} cpm</span>
                <span>{fmt.pct(live.accuracy)} acc</span>
                <span>{fmt.pct(live.progress)}</span>
              </>
            )}
          </div>
          {loaded ? (
            <TypingView
              config={config}
              attemptKey={attemptKey}
              heightPx={heightPx}
              onLive={setLive}
              onComplete={onComplete}
            />
          ) : (
            <div
              style={{ height: heightPx }}
              className="text-sub"
              data-testid="loading-history"
            >
              loading history…
            </div>
          )}
        </>
      )}
    </section>
  );
}
