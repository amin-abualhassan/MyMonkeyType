import { describe, expect, it } from "vitest";
import {
  DEFAULT_SESSION,
  MAX_REPEATS,
  type SessionSettings,
} from "../content/filters.ts";
import {
  afterAttempt,
  currentSnippet,
  elapsed,
  needsRepeat,
  pause,
  progressLabel,
  resume,
  skip,
  startRun,
} from "./session-runner.ts";

const settings = (over: Partial<SessionSettings> = {}): SessionSettings => ({
  ...DEFAULT_SESSION,
  ...over,
});
let n = 0;
const done = (accuracy = 1) => ({ id: `att-${n++}`, accuracy });

describe("session runner", () => {
  it("walks the queue once each and finishes", () => {
    let run = startRun(["a", "b"], settings(), 0, "s1");
    expect(currentSnippet(run)).toBe("a");
    expect(progressLabel(run, 0)).toBe("1 / 2");
    run = afterAttempt(run, done(), 10);
    expect(currentSnippet(run)).toBe("b");
    expect(progressLabel(run, 0)).toBe("2 / 2");
    run = afterAttempt(run, done(), 20);
    expect(run.finished).toBe(true);
    expect(currentSnippet(run)).toBeNull();
    expect(run.attemptIds).toHaveLength(2);
  });

  it("an empty queue is finished at once", () => {
    expect(startRun([], settings(), 0, "s").finished).toBe(true);
  });

  it("repeats each snippet N times", () => {
    let run = startRun(["a", "b"], settings({ repeatEach: 3 }), 0, "s");
    run = afterAttempt(run, done(), 1);
    run = afterAttempt(run, done(), 2);
    expect(currentSnippet(run)).toBe("a");
    expect(progressLabel(run, 2)).toBe("1 / 2 (again ×3)");
    run = afterAttempt(run, done(), 3);
    expect(currentSnippet(run)).toBe("b");
  });

  it("repeats until the accuracy target, with a safety cap", () => {
    let run = startRun(
      ["a", "b"],
      settings({ repeatUntilAccuracy: 0.95 }),
      0,
      "s",
    );
    run = afterAttempt(run, done(0.9), 1);
    expect(currentSnippet(run)).toBe("a");
    run = afterAttempt(run, done(0.96), 2);
    expect(currentSnippet(run)).toBe("b");
    for (let i = 0; i < MAX_REPEATS; i++)
      run = afterAttempt(run, done(0.5), 3 + i);
    expect(run.finished).toBe(true);
  });

  it("repeat N and until X combine: at least N, then until X", () => {
    const run = {
      ...startRun(
        ["a"],
        settings({ repeatEach: 2, repeatUntilAccuracy: 0.9 }),
        0,
        "s",
      ),
      repeatsDone: 1,
    };
    expect(needsRepeat(run, 1)).toBe(true);
    expect(needsRepeat({ ...run, repeatsDone: 2 }, 1)).toBe(false);
    expect(needsRepeat({ ...run, repeatsDone: 2 }, 0.5)).toBe(true);
  });

  it("a time-limited session ends after the snippet in progress when time is up", () => {
    let run = startRun(
      ["a", "b", "c"],
      settings({ size: { kind: "minutes", n: 1 } }),
      0,
      "s",
    );
    expect(progressLabel(run, 15_000)).toBe("1 · 0:45 left");
    run = afterAttempt(run, done(), 30_000);
    expect(currentSnippet(run)).toBe("b");
    run = afterAttempt(run, done(), 61_000);
    expect(run.finished).toBe(true);
  });

  it("pauses don't count towards the time limit", () => {
    let run = startRun(
      ["a", "b"],
      settings({ size: { kind: "minutes", n: 1 } }),
      0,
      "s",
    );
    run = pause(run, 10_000);
    expect(elapsed(run, 50_000)).toBe(10_000);
    run = resume(run, 50_000);
    run = afterAttempt(run, done(), 60_000);
    expect(run.finished).toBe(false);
    expect(elapsed(run, 60_000)).toBe(20_000);
    expect(pause(pause(run, 1), 2).pausedAt).toBe(1);
    expect(resume(run, 5)).toBe(run);
  });

  it("skip moves on and remembers what was skipped", () => {
    let run = startRun(["a", "b"], settings({ repeatEach: 2 }), 0, "s");
    run = afterAttempt(run, done(), 1);
    run = skip(run, 2);
    expect(currentSnippet(run)).toBe("b");
    expect(run.repeatsDone).toBe(0);
    expect(run.skipped).toEqual(["a"]);
    run = skip(run, 3);
    expect(run.finished).toBe(true);
  });
});
