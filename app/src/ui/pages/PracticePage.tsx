import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import { useSearchParams } from "react-router";
import { selectSnippets, type PracticeSetup } from "../../content/filters.ts";
import { decodeSetup, withSetup } from "../../content/setup-url.ts";
import { useContent } from "../../content/store.ts";
import { useData } from "../../data/store.ts";
import { currentSnippet } from "../../practice/session-runner.ts";
import {
  findPreset,
  type PracticeData,
  type Preset,
} from "../../presets/presets.ts";
import {
  useActivePreset,
  useDecks,
  usePresetStore,
  useUi,
} from "../app-state.ts";
import { focusClass, useFocusHidden } from "../AppearanceRoot.tsx";
import { maybeRandomTheme, useEffectiveAppearance } from "../appearance.ts";
import { AttemptView, type AttemptSettings } from "../practice/AttemptView.tsx";
import { PauseMenu } from "../practice/PauseMenu.tsx";
import { readPracticeParams } from "../practice/practice-params.ts";
import { PresetBar } from "../practice/PresetBar.tsx";
import {
  beginRun,
  endRun,
  nextAttempt,
  nextEndsRun,
  recordAttempt,
  restartSnippet,
  resumeRun,
  runMeta,
  skipSnippet,
  togglePause,
  skipMissing,
  LAST_SETUP_KEY,
  type LastSession,
} from "../practice/run-actions.ts";
import { activeSession } from "../practice/active-session.ts";
import { useFilterEnv, useSelection } from "../practice/selection.ts";
import { SessionSummaryView } from "../practice/SessionSummaryView.tsx";
import { SetupDrawer } from "../practice/SetupDrawer.tsx";
import {
  STREAM_ID_PREFIX,
  StreamHost,
  isStreamId,
  isStreamMode,
} from "../practice/StreamHost.tsx";
import { practiceModeOf } from "../../content/filters.ts";
import { SolveView } from "../questions/SolveView.tsx";
import {
  QUESTION_ID_PREFIX,
  QuestionHost,
  isQuestionId,
} from "../questions/QuestionHost.tsx";
import { RecipeHost } from "../practice/RecipeHost.tsx";
import {
  MODE_DEFAULTS_KEY,
  readModeDefaults,
  withModeDefaults,
} from "../../practice/mode-defaults.ts";
import { TodayPanel } from "../practice/TodayPanel.tsx";
import { stepLabel } from "../../practice/recipes.ts";
import {
  endRecipe,
  recipeSetAside,
  recipeStepEnded,
  recipeStepRestart,
  recipeStepRunId,
  recipeStreamUsed,
  resumeRecipe,
  savedRecipe,
  useRecipe,
} from "../practice/recipe-actions.ts";

/** Practice (§5.2): the typing screen driven by a session built from the setup in the URL. */
export function PracticePage() {
  const [search, setSearch] = useSearchParams();
  const setup = useMemo(() => decodeSetup(search), [search]);
  const direct = search.get("snippet");
  const params = useMemo(() => readPracticeParams(search), [search]);
  const loaded = useData((s) => s.loaded);
  const lastSession = useData((s) => s.user.lastSession) as LastSession | null;
  const lastSetup = useData((s) => s.user.settings[LAST_SETUP_KEY]);
  const snippets = useContent((s) => s.snippets);
  const decks = useDecks();
  const env = useFilterEnv();
  const { matching } = useSelection(setup);
  const run = useUi((s) => s.run);
  // P2-6: a recipe in progress (its steps run as ordinary sessions)
  const recipe = useRecipe((s) => s.run);
  const modeDefaultsRaw = useData((s) => s.user.settings[MODE_DEFAULTS_KEY]);
  const modeDefaults = useMemo(
    () => readModeDefaults(modeDefaultsRaw),
    [modeDefaultsRaw],
  );
  const runAttempts = useUi((s) => s.runAttempts);
  const drawerOpen = useUi((s) => s.drawerOpen);
  const paused = useUi((s) => s.paused);
  const store = usePresetStore();
  const activeEditor = useActivePreset("editor");
  const look = useEffectiveAppearance();
  const focusHidden = useFocusHidden();
  const lookId = setup.session.appearancePreset;

  // the session's appearance preset applies while you are on this page
  useEffect(() => {
    useUi.setState({ sessionLook: lookId === "current" ? null : lookId });
    return () => useUi.setState({ sessionLook: null });
  }, [lookId]);

  const begin = (s: PracticeSetup, key: string) => {
    // P2-4: a sprint or symbol drill is one step holding the whole stream
    const queue = isStreamMode(s.session)
      ? [`${STREAM_ID_PREFIX}${practiceModeOf(s.session)}`]
      : practiceModeOf(s.session) === "questions"
        ? [`${QUESTION_ID_PREFIX}session`]
        : key.startsWith("snippet:")
          ? [key.slice(8)]
          : selectSnippets(snippets, s, env).queue;
    beginRun(queue, s, key, withSetup(new URLSearchParams(), s).toString());
  };

  const startRequest = useUi((s) => s.startRequest);
  const bare = search.toString() === "";
  const noRun = run === null;

  // Which session to run, decided when history and content are in, when
  // ?snippet= changes, when another page asks for a setup (requestStart), or
  // when the run is cleared. Not on every URL change: the setup drawer edits
  // the URL, and that only starts a session with "start".
  const decide = useEffectEvent(() => {
    if (startRequest) {
      // another page (library, stats, palette) asked for exactly this setup
      useUi.setState({ startRequest: null });
      const q = new URLSearchParams(startRequest.query);
      if (search.toString() !== q.toString()) setSearch(q, { replace: true });
      begin(decodeSetup(q), "setup");
      return;
    }
    if (direct) {
      if (!run || runMeta().key !== `snippet:${direct}`)
        begin(setup, `snippet:${direct}`);
      return;
    }
    // P2-6: a recipe left unfinished is resumed like a session, on "/" or
    // on its running step's own URL (a reload in the middle of a step)
    const saved = !run && !useRecipe.getState().run ? savedRecipe() : null;
    const stepHere =
      saved?.phase === "running" &&
      saved.query !== null &&
      withSetup(
        new URLSearchParams(),
        decodeSetup(new URLSearchParams(saved.query)),
      ).toString() === withSetup(new URLSearchParams(), setup).toString();
    if (saved && (bare || stepHere)) {
      resumeRecipe(saved);
      if (saved.phase !== "running") return; // its interstitial
      const q = new URLSearchParams(saved.query ?? "");
      setSearch(q, { replace: true });
      if (lastSession && lastSession.run.id === saved.stepRunId) {
        if (!lastSession.run.finished) {
          resumeRun(lastSession); // a timed step keeps its time used
          return;
        }
        // a reload on the step's last results: the step is done, not redone
        recipeStepEnded({
          skipped: false,
          attemptIds: [...lastSession.run.attemptIds],
        });
        return;
      }
      // the step's session is gone: run the step again
      recipeStepRestart();
      begin(decodeSetup(q), "setup");
      return;
    }
    if (bare) {
      // "/" (the nav link): carry on with the session you have; else the last
      // unfinished one; else the setup you practised last (§5.2.1)
      if (run) {
        if (runMeta().query)
          setSearch(new URLSearchParams(runMeta().query), { replace: true });
        return;
      }
      if (lastSession && !lastSession.run.finished) {
        setSearch(new URLSearchParams(lastSession.query), { replace: true });
        resumeRun(lastSession);
        return;
      }
      if (typeof lastSetup === "string" && lastSetup) {
        const q = new URLSearchParams(lastSetup);
        setSearch(q, { replace: true });
        begin(decodeSetup(q), "setup");
        return;
      }
      begin(setup, "setup");
      return;
    }
    if (run && runMeta().key === "setup") return;
    begin(setup, "setup");
  });
  useEffect(() => {
    if (!loaded || snippets.length === 0) return;
    decide();
  }, [loaded, snippets.length, direct, startRequest, noRun]);

  // P2-6: the running step's session id, and its end
  const runId = run?.id ?? null;
  const runDone = run?.finished ?? false;
  useLayoutEffect(() => {
    const r = useRecipe.getState().run;
    if (!r || r.phase !== "running" || !runId) return;
    if (r.stepRunId === null) recipeStepRunId(runId);
    else if (r.stepRunId === runId) {
      if (runDone) {
        const ids = useUi.getState().run?.attemptIds ?? [];
        // a stream step ended early (pause menu): its items are in history
        // under the step's stream id
        const streamed = useData
          .getState()
          .attempts.filter((a) => a.sprintId === `${r.id}-${r.index}`)
          .map((a) => a.id);
        recipeStepEnded({
          skipped: false,
          attemptIds: [...new Set([...ids, ...streamed])],
        });
      }
    } else recipeSetAside(); // you started something else
  }, [runId, runDone, recipe?.phase, recipe?.stepRunId]);

  // the snippet on screen left the library (deleted, or its file is broken)
  const current = run && !run.finished ? currentSnippet(run) : null;
  const missing = isStreamId(current) || isQuestionId(current) ? null : current;
  const missingGone =
    missing !== null && !snippets.some((s) => s.id === missing);
  useEffect(() => {
    if (missingGone && missing) skipMissing(missing);
  }, [missingGone, missing]);

  // back to the editor when an overlay closes (pause menu, drawer, palette):
  // in the same commit that removes it, so a key typed right after isn't
  // lost; once more a frame later in case the overlay's focus trap ran last
  const paletteOpen = useUi((s) => s.paletteOpen);
  // the note-a-miss box holds its own focus while open (real-Chrome finding:
  // opened from the palette, its text went back into the editor)
  const missBoxOpen = useUi((s) => s.missBox !== null);
  const overlay = paused || drawerOpen || paletteOpen || missBoxOpen;
  useLayoutEffect(() => {
    if (overlay) return;
    activeSession()?.focus();
    const id = requestAnimationFrame(() => activeSession()?.focus());
    return () => cancelAnimationFrame(id);
  }, [overlay]);

  const setSetup = (next: PracticeSetup) =>
    setSearch(withSetup(search, next), { replace: true });
  const openDrawer = () => useUi.setState({ drawerOpen: true });
  const start = (s: PracticeSetup) => {
    const next = withSetup(search, s);
    next.delete("snippet");
    setSearch(next);
    begin(s, "setup");
  };
  const applyPreset = (p: Preset<PracticeData>) => {
    if (p.data.continueLast && lastSession && !lastSession.run.finished) {
      setSearch(new URLSearchParams(lastSession.query));
      resumeRun(lastSession);
      return;
    }
    start(p.data.setup);
  };

  const liveSettings = useMemo<AttemptSettings>(() => {
    // P2-7: your mode defaults fill in what the setup leaves out
    const s = withModeDefaults(setup.session, modeDefaults);
    const preset =
      (s.editorPreset !== "current"
        ? findPreset(store, "editor", s.editorPreset)
        : undefined) ?? activeEditor;
    const behavior = {
      ...preset.data,
      ...(s.mistakeMode !== "current" ? { mistakeMode: s.mistakeMode } : {}),
    };
    return {
      session: s,
      behavior,
      editorPresetId: preset.id,
      appearance: {
        fontFamily: params.font ?? look.fontFamily,
        fontSize: params.size ?? look.fontSize,
        lineHeight:
          params.size === null
            ? look.lineHeight
            : Math.round(params.size * 1.6),
        lineNumbers: params.lineNumbers ?? look.lineNumbers,
        ligatures: params.ligatures ?? look.ligatures,
        minimap: look.minimap,
        caretStyle: look.caretStyle,
        smoothCaret: look.smoothCaret,
        currentLineHighlight: true,
        scrollAnchor:
          look.layout === "monkeytype" ? (look.scrollAnchor ?? 0.33) : null,
        typedFadeIn: look.typedFadeIn ?? false,
        scrollbars: look.layout === "vscode",
      },
      showShape: params.shape || (look.showShape ?? false),
      seed: setup.seed,
      display: { layout: look.layout, liveStats: look.liveStats },
    };
  }, [setup, store, activeEditor, params, look, modeDefaults]);

  // While the setup drawer is open, the attempt behind it keeps the settings
  // it had: every toggle would otherwise rebuild the editor under the drawer
  // (slow with a big library, and the drawer's controls lag). Changes apply
  // on close, or with "start".
  const [held, setHeld] = useState({
    open: drawerOpen,
    settings: liveSettings,
  });
  if (held.open !== drawerOpen) {
    setHeld({ open: drawerOpen, settings: liveSettings });
  }
  const attemptSettings = drawerOpen ? held.settings : liveSettings;

  const id = run ? currentSnippet(run) : null;
  const step = run ? `${run.id}|${run.index}|${run.repeatsDone}` : null;

  // "random theme": a new theme for every new snippet
  useEffect(() => {
    if (step) maybeRandomTheme();
  }, [step]);
  const snippet = id ? snippets.find((s) => s.id === id) : undefined;
  const settingsKey = JSON.stringify([
    attemptSettings.behavior,
    attemptSettings.session,
    attemptSettings.appearance,
  ]);

  let body: React.ReactNode;
  if (!loaded) {
    body = (
      <p className="text-sub" data-testid="loading-history">
        loading history…
      </p>
    );
  } else if (snippets.length === 0) {
    body = (
      <p className="text-sub">No snippets yet: add files under content/.</p>
    );
  } else if (recipe && recipe.phase !== "running") {
    body = (
      <RecipeHost
        run={recipe}
        onClose={() => {
          endRecipe();
          setSearch(new URLSearchParams(), { replace: true });
          useUi.setState({ run: null });
        }}
      />
    );
  } else if (run?.finished) {
    body =
      run.queue.length > 1 || run.settings.size.kind === "minutes" ? (
        <SessionSummaryView
          attempts={runAttempts}
          masteryAtStart={runMeta().masteryAtStart}
          onAgain={() => start(setup)}
          onSetup={openDrawer}
        />
      ) : (
        <div className="space-y-3 text-sub" data-testid="run-done">
          <p>done.</p>
          <button
            type="button"
            className="text-main hover:underline"
            onClick={() => start(setup)}
          >
            start a session from the setup →
          </button>
        </div>
      );
  } else if (run && run.queue.length === 0) {
    body = (
      <p className="text-sub" data-testid="run-empty">
        Nothing matches this setup.{" "}
        <button
          type="button"
          className="text-main hover:underline"
          onClick={openDrawer}
        >
          change the setup
        </button>
      </p>
    );
  } else if (run && isStreamId(id)) {
    // the stream fixes its items when it mounts: from the run's own setup,
    // not the URL, which can lag a run started by requestStart (a recipe
    // step, the palette, Today's extras)
    const q = runMeta().query;
    const streamSetup = q ? decodeSetup(new URLSearchParams(q)) : setup;
    body = (
      <StreamHost
        key={`${run.id}|${runMeta().restarts}`}
        setup={{
          ...streamSetup,
          session: withModeDefaults(streamSetup.session, modeDefaults),
        }}
        settings={attemptSettings}
        sessionId={run.id}
        onAgain={() => start(setup)}
        {...(recipe?.phase === "running"
          ? {
              recipeRunId: recipe.id,
              usedMs: recipe.streamUsedMs,
              streamId: `${recipe.id}-${recipe.index}`,
              onUsed: recipeStreamUsed,
              onDone: (rec: { id: string; attemptIds: string[] }) =>
                recipeStepEnded({
                  skipped: false,
                  attemptIds: rec.attemptIds,
                  sprintId: rec.id,
                }),
            }
          : {})}
      />
    );
  } else if (run && isQuestionId(id)) {
    // like a stream: the session plans its questions when it mounts, from
    // the run's own setup
    const q = runMeta().query;
    const questionSetup = q ? decodeSetup(new URLSearchParams(q)) : setup;
    body = (
      <QuestionHost
        key={`${run.id}|${runMeta().restarts}`}
        setup={questionSetup}
        settings={attemptSettings}
        sessionId={run.id}
        onAgain={() => start(setup)}
        {...(recipe?.phase === "running"
          ? {
              recipeRunId: recipe.id,
              onDone: (r: { attemptIds: string[] }) =>
                recipeStepEnded({
                  skipped: false,
                  attemptIds: r.attemptIds,
                }),
            }
          : {})}
      />
    );
  } else if (
    run &&
    snippet &&
    practiceModeOf(attemptSettings.session) === "solve" &&
    snippet.hasPrefill
  ) {
    // S5: solve from blank, graded by the snippet's tests
    body = (
      <SolveView
        key={`${run.id}|${run.index}|${run.repeatsDone}|${runMeta().restarts}|${snippet.hash}`}
        snippet={snippet}
        settings={attemptSettings}
        sessionId={run.id}
        attemptKey={`${run.id}|${run.index}|${run.repeatsDone}|${runMeta().restarts}`}
        onRecorded={recordAttempt}
        onNext={nextAttempt}
        {...(recipe?.phase === "running" ? { recipeRunId: recipe.id } : {})}
        nextLabel={nextEndsRun() ? "finish" : "next"}
      />
    );
  } else if (run && snippet) {
    body = (
      <AttemptView
        key={`${run.id}|${run.index}|${run.repeatsDone}|${runMeta().restarts}|${snippet.hash}|${settingsKey}`}
        snippet={snippet}
        settings={attemptSettings}
        sessionId={run.id}
        attemptKey={`${run.id}|${run.index}|${run.repeatsDone}`}
        onRecorded={recordAttempt}
        onNext={nextAttempt}
        {...(recipe?.phase === "running" ? { recipeRunId: recipe.id } : {})}
        nextLabel={nextEndsRun() ? "finish" : "next"}
      />
    );
  } else if (run && id && !snippet) {
    // the snippet left the library: the effect above moves on
    body = null;
  } else {
    body = null;
  }

  return (
    <section
      data-testid="page-practice"
      className={
        look.layout === "vscode" ? "w-full py-2" : "mx-auto max-w-5xl py-2"
      }
    >
      <div className={focusClass(focusHidden)}>
        <PresetBar
          setup={setup}
          matching={matching.length}
          run={run}
          editorName={
            attemptSettings.behavior.mistakeMode +
            " · " +
            attemptSettings.editorPresetId
          }
          onOpen={openDrawer}
          onRestart={restartSnippet}
          onSkip={skipSnippet}
          {...(recipe
            ? {
                onEndRecipe: recipeSetAside,
                recipeLabel: `${recipe.name} · step ${Math.min(recipe.index + 1, recipe.data.steps.length)}/${recipe.data.steps.length}${
                  recipe.phase === "running" && recipe.data.steps[recipe.index]
                    ? ` · ${stepLabel(recipe.data.steps[recipe.index]!)}`
                    : ""
                }`,
              }
            : {})}
        />
        {!recipe && <TodayPanel />}
      </div>
      {body}
      {drawerOpen && (
        <SetupDrawer
          setup={setup}
          onChange={setSetup}
          onStart={start}
          onPreset={applyPreset}
          onClose={() => useUi.setState({ drawerOpen: false })}
        />
      )}
      {paused && (
        <PauseMenu
          onResume={togglePause}
          onRestart={restartSnippet}
          onSkip={skipSnippet}
          onSetup={() => {
            togglePause();
            openDrawer();
          }}
          onEnd={endRun}
        />
      )}
      <span hidden data-testid="decks-count">
        {decks.length}
      </span>
    </section>
  );
}
