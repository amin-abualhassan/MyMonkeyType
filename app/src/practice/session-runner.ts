/**
 * A practice session as a pure state machine (§5.2): a queue of snippets,
 * repeats ("N times", "until accuracy X%"), time-limited sessions, skip,
 * restart and pause.
 */
import {
  CLEAN_ACCURACY,
  MAX_REPEATS,
  type SessionSettings,
} from "../content/filters.ts";

/** Safety cap for "repeat until N clean in a row" (P2-2). */
export const MAX_CLEAN_REPEATS = 20;

export type RunState = {
  id: string;
  queue: string[];
  /** position in the queue */
  index: number;
  /** attempts done on the current snippet */
  repeatsDone: number;
  attemptIds: string[];
  skipped: string[];
  startedAt: number;
  /** pause time so far, excluded from a time-limited session */
  pausedMs: number;
  pausedAt: number | null;
  settings: SessionSettings;
  finished: boolean;
  /** clean attempts in a row on the current snippet (P2-2; absent in runs saved before Phase 2) */
  cleanStreak?: number;
};

/** What the runner needs to know about a finished attempt. */
export type RunAttempt = {
  id: string;
  accuracy: number;
  hints?: readonly unknown[];
  /** D2.5 */
  revealed?: boolean;
};

/** P2-2: 98% or better and no hints. */
export function isClean(a: RunAttempt): boolean {
  // D2.5: a revealed answer is never clean
  return (
    a.accuracy >= CLEAN_ACCURACY && (a.hints?.length ?? 0) === 0 && !a.revealed
  );
}

export function startRun(
  queue: string[],
  settings: SessionSettings,
  now: number,
  id: string,
): RunState {
  return {
    id,
    queue,
    index: 0,
    repeatsDone: 0,
    attemptIds: [],
    skipped: [],
    startedAt: now,
    pausedMs: 0,
    pausedAt: null,
    settings,
    finished: queue.length === 0,
  };
}

export function currentSnippet(run: RunState): string | null {
  return run.finished ? null : (run.queue[run.index] ?? null);
}

/** Active session time, without pauses. */
export function elapsed(run: RunState, now: number): number {
  const pausedNow = run.pausedAt === null ? 0 : now - run.pausedAt;
  return now - run.startedAt - run.pausedMs - pausedNow;
}

function timeUp(run: RunState, now: number): boolean {
  const size = run.settings.size;
  return size.kind === "minutes" && elapsed(run, now) >= size.n * 60_000;
}

function advance(run: RunState, now: number): RunState {
  const index = run.index + 1;
  return {
    ...run,
    index,
    repeatsDone: 0,
    cleanStreak: 0,
    finished: index >= run.queue.length || timeUp(run, now),
  };
}

/** Does the current snippet need another attempt? */
export function needsRepeat(run: RunState, accuracy: number): boolean {
  const { repeatEach, repeatUntilAccuracy, repeatUntilClean } = run.settings;
  if (run.repeatsDone < repeatEach) return true;
  if (repeatUntilClean && (run.cleanStreak ?? 0) < repeatUntilClean)
    return run.repeatsDone < MAX_CLEAN_REPEATS;
  if (repeatUntilAccuracy !== null && accuracy < repeatUntilAccuracy) {
    return run.repeatsDone < Math.max(repeatEach, MAX_REPEATS);
  }
  return false;
}

/** Record a finished attempt and move on (or repeat the same snippet). */
export function afterAttempt(
  run: RunState,
  attempt: RunAttempt,
  now: number,
): RunState {
  const next: RunState = {
    ...run,
    repeatsDone: run.repeatsDone + 1,
    cleanStreak: isClean(attempt) ? (run.cleanStreak ?? 0) + 1 : 0,
    attemptIds: [...run.attemptIds, attempt.id],
  };
  if (needsRepeat(next, attempt.accuracy) && !timeUp(next, now)) return next;
  return advance(next, now);
}

export function skip(run: RunState, now: number): RunState {
  const id = currentSnippet(run);
  return advance(
    { ...run, skipped: id ? [...run.skipped, id] : run.skipped },
    now,
  );
}

export function pause(run: RunState, now: number): RunState {
  return run.pausedAt === null ? { ...run, pausedAt: now } : run;
}

export function resume(run: RunState, now: number): RunState {
  if (run.pausedAt === null) return run;
  return {
    ...run,
    pausedMs: run.pausedMs + (now - run.pausedAt),
    pausedAt: null,
  };
}

export function finish(run: RunState): RunState {
  return { ...run, finished: true };
}

/** "3 / 10", or for a time-limited session "3 · 12:34 left". */
export function progressLabel(run: RunState, now: number): string {
  const n = Math.min(run.index + 1, run.queue.length);
  const clean = run.settings.repeatUntilClean;
  const repeat =
    run.repeatsDone > 0
      ? ` (again ×${run.repeatsDone + 1}${clean ? `, ${run.cleanStreak ?? 0}/${clean} clean` : ""})`
      : "";
  if (run.settings.size.kind === "minutes") {
    const left = Math.max(0, run.settings.size.n * 60_000 - elapsed(run, now));
    const m = Math.floor(left / 60_000);
    const s = Math.floor((left % 60_000) / 1000);
    return `${n} · ${m}:${String(s).padStart(2, "0")} left${repeat}`;
  }
  return `${n} / ${run.queue.length}${repeat}`;
}
