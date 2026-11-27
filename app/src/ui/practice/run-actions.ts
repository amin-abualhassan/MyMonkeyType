/**
 * Starting and moving through practice sessions (writes the UI store and
 * remembers the last session in user.json for "Continue last session").
 * A run only becomes the last session once it moves (an attempt, a skip,
 * the end): the practice page starts a run on every load, and that must not
 * replace the session you want to continue. The setup itself is remembered
 * at once (settings.lastSetup) for "save as" of practice presets.
 */
import type { PracticeSetup } from "../../content/filters.ts";
import type { AttemptRecord } from "../../data/schema.ts";
import { updateUser, useData } from "../../data/store.ts";
import { groupBySnippet } from "../../practice/stats.ts";
import { practiceOptions } from "../../practice/options.ts";
import { masteredLevel, type MasteryLevel } from "../../practice/mastery.ts";
import {
  afterAttempt,
  currentSnippet,
  finish,
  pause,
  resume,
  skip,
  startRun,
  type RunState,
} from "../../practice/session-runner.ts";
import { useUi } from "../app-state.ts";

export type LastSession = { run: RunState; query: string };

type RunMeta = {
  /** what started the run: "setup" or "snippet:<id>" */
  key: string;
  query: string;
  masteryAtStart: Record<string, MasteryLevel>;
  restarts: number;
  /** the record of the attempt on screen, applied on "next" */
  pending: AttemptRecord | null;
};

let meta: RunMeta = {
  key: "",
  query: "",
  masteryAtStart: {},
  restarts: 0,
  pending: null,
};

export function runMeta(): Readonly<RunMeta> {
  return meta;
}

function masterySnapshot(
  queue: readonly string[],
): Record<string, MasteryLevel> {
  const { attempts, user } = useData.getState();
  const grouped = groupBySnippet(attempts);
  const mastery = practiceOptions(user.settings).mastery;
  return Object.fromEntries(
    queue.map((id) => [id, masteredLevel(grouped.get(id) ?? [], mastery)]),
  );
}

function remember(run: RunState): void {
  // saved as paused: time away doesn't count against a timed session
  const last: LastSession = {
    run: run.finished ? run : pause(run, Date.now()),
    query: meta.query,
  };
  updateUser((u) => ({ ...u, lastSession: last }));
}

/** The query of the setup practised last (key in user.settings). */
export const LAST_SETUP_KEY = "lastSetup";

export function beginRun(
  queue: string[],
  setup: PracticeSetup,
  key: string,
  query: string,
): void {
  const run = startRun(queue, setup.session, Date.now(), crypto.randomUUID());
  meta = {
    key,
    query,
    masteryAtStart: masterySnapshot(queue),
    restarts: 0,
    pending: null,
  };
  useUi.setState({ run, runAttempts: [], paused: false, drawerOpen: false });
  if (useData.getState().user.settings[LAST_SETUP_KEY] !== query) {
    updateUser((u) => ({
      ...u,
      settings: { ...u.settings, [LAST_SETUP_KEY]: query },
    }));
  }
}

/** Resume a saved run (Continue last session). */
export function resumeRun(last: LastSession): void {
  meta = {
    key: "setup",
    query: last.query,
    masteryAtStart: masterySnapshot(last.run.queue),
    restarts: 0,
    pending: null,
  };
  useUi.setState({
    run: resume(last.run, Date.now()),
    runAttempts: [],
    paused: false,
    drawerOpen: false,
  });
}

/** An attempt finished: keep it until "next". */
export function recordAttempt(record: AttemptRecord): void {
  meta.pending = record;
  useUi.setState((s) => ({ runAttempts: [...s.runAttempts, record] }));
  const { run } = useUi.getState();
  if (run) remember(afterAttempt(run, record, Date.now()));
}

/** Would "next" end the session? (for the button label) */
export function nextEndsRun(): boolean {
  const { run } = useUi.getState();
  if (!run || !meta.pending) return false;
  return afterAttempt(run, meta.pending, Date.now()).finished;
}

export function nextAttempt(): void {
  const { run } = useUi.getState();
  if (!run) return;
  const next = meta.pending ? afterAttempt(run, meta.pending, Date.now()) : run;
  meta.pending = null;
  useUi.setState({ run: next });
  remember(next);
}

/**
 * Ask the practice page to start a new session with this setup (from another
 * page or the palette). The page starts it with exactly this query, whenever
 * the URL change lands.
 */
export function requestStart(query: string): void {
  useUi.setState((s) => ({
    run: null,
    startRequest: { query, n: (s.startRequest?.n ?? 0) + 1 },
    drawerOpen: false,
  }));
}

/** The snippet on screen left the library (file deleted or broken): move on, once. */
export function skipMissing(id: string): void {
  const { run } = useUi.getState();
  if (!run || run.finished || currentSnippet(run) !== id) return;
  skipSnippet();
}

export function skipSnippet(): void {
  const { run } = useUi.getState();
  if (!run || run.finished) return;
  meta.pending = null;
  const next = skip(run, Date.now());
  useUi.setState({ run: next, paused: false });
  remember(next);
}

export function restartSnippet(): void {
  meta.restarts++;
  meta.pending = null;
  useUi.setState((s) => ({ run: s.run ? { ...s.run } : null, paused: false }));
}

export function togglePause(): void {
  const { run, paused } = useUi.getState();
  if (!run || run.finished) return;
  useUi.setState({
    paused: !paused,
    // focus mode fades the page back in on pause
    ...(paused ? {} : { typing: false }),
    run: paused ? resume(run, Date.now()) : pause(run, Date.now()),
  });
}

export function endRun(): void {
  const { run } = useUi.getState();
  if (!run) return;
  const done = finish(run);
  useUi.setState({ run: done, paused: false });
  remember(done);
}

/** A chunk session on one snippet (P2-2): repeat until 3 clean in a row. */
export function chunkQuery(id: string, first: number, last: number): string {
  return new URLSearchParams({
    ids: id,
    size: "all",
    pmode: "chunk",
    chunk: `${first + 1}-${last + 1}`,
    clean: "3",
  }).toString();
}
