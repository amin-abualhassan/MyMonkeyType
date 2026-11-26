import { describe, expect, it } from "vitest";
import type { AttemptRecord } from "../data/schema.ts";
import {
  autoFadeLevel,
  masteredLevel,
  qualifiesForMastery,
} from "./mastery.ts";
import { comparison, groupBySnippet, snippetStats, trendOf } from "./stats.ts";
import { heatmap } from "./heatmap.ts";
import { summarizeSession } from "./summary.ts";
import {
  NEVER_PRACTISED_WEAKNESS,
  weaknessParts,
  weaknessScore,
} from "./weakness.ts";

let n = 0;
function attempt(over: Partial<AttemptRecord> = {}): AttemptRecord {
  n++;
  return {
    v: 1,
    id: `attempt-${n}`.padEnd(8, "x"),
    snippetId: "s",
    contentHash: "h1",
    sessionId: null,
    startedAt: new Date(2026, 0, 1, 0, 0, n).toISOString(),
    finishedAt: new Date(2026, 0, 1, 0, 1, n).toISOString(),
    completed: true,
    submittedWithMistakes: false,
    mistakesLeft: 0,
    fadeLevel: 0,
    fadeSeed: 1,
    mistakeMode: "strict",
    editorPresetId: "leetcode",
    usedPrefill: true,
    activeMs: 30_000,
    effectiveChars: 200,
    cpm: 400,
    wpm: 80,
    keystrokes: 210,
    contentKeystrokes: 200,
    correctKeystrokes: 200,
    accuracy: 1,
    backspaces: 0,
    pasteAttempts: 0,
    errors: [],
    hesitations: [],
    hints: [],
    timePerLine: [],
    ...over,
  };
}
const hint = [{ line: 0, col: 0, kind: "token" as const }];

describe("mastery", () => {
  it("needs the last 2 attempts at the level or higher, >= 95%, no hints, completed", () => {
    expect(masteredLevel([])).toBe(-1);
    expect(masteredLevel([attempt()])).toBe(-1);
    expect(masteredLevel([attempt(), attempt()])).toBe(0);
    expect(
      masteredLevel([attempt({ accuracy: 0.95 }), attempt({ accuracy: 0.95 })]),
    ).toBe(0);
    expect(masteredLevel([attempt(), attempt({ accuracy: 0.949 })])).toBe(-1);
    expect(masteredLevel([attempt(), attempt({ hints: hint })])).toBe(-1);
    expect(masteredLevel([attempt(), attempt({ completed: false })])).toBe(-1);
  });

  it("only the last 2 count", () => {
    expect(
      masteredLevel([attempt({ accuracy: 0.5 }), attempt(), attempt()]),
    ).toBe(0);
    expect(
      masteredLevel([attempt(), attempt(), attempt({ accuracy: 0.5 })]),
    ).toBe(-1);
  });

  it("higher fade levels count for lower ones; the highest mastered wins", () => {
    expect(
      masteredLevel([attempt({ fadeLevel: 2 }), attempt({ fadeLevel: 3 })]),
    ).toBe(2);
    expect(
      masteredLevel([attempt({ fadeLevel: 3 }), attempt({ fadeLevel: 3 })]),
    ).toBe(3);
    // a failed attempt at a higher level also counts against the lower ones
    expect(
      masteredLevel([
        attempt({ fadeLevel: 1 }),
        attempt({ fadeLevel: 1 }),
        attempt({ fadeLevel: 2, accuracy: 0.6 }),
      ]),
    ).toBe(-1);
    // …while easier attempts don't erase a level mastered higher up
    expect(
      masteredLevel([
        attempt({ fadeLevel: 2 }),
        attempt({ fadeLevel: 2 }),
        attempt({ fadeLevel: 0, accuracy: 0.6 }),
      ]),
    ).toBe(2);
  });

  it("thresholds are configurable", () => {
    const opts = { minAccuracy: 0.8, window: 3 };
    expect(
      masteredLevel(
        [attempt({ accuracy: 0.85 }), attempt({ accuracy: 0.85 })],
        opts,
      ),
    ).toBe(-1);
    expect(
      masteredLevel(
        [attempt({ accuracy: 0.85 }), attempt(), attempt({ accuracy: 0.8 })],
        opts,
      ),
    ).toBe(0);
    expect(qualifiesForMastery(attempt({ accuracy: 0.8 }), opts)).toBe(true);
  });

  it("auto fade is mastered + 1, capped at 3", () => {
    expect([-1, 0, 1, 2, 3].map((m) => autoFadeLevel(m as -1))).toEqual([
      0, 1, 2, 3, 3,
    ]);
  });
});

describe("stats", () => {
  it("summarises one snippet's attempts", () => {
    const list = [
      attempt({
        accuracy: 0.9,
        cpm: 300,
        activeMs: 40_000,
        errors: [{ line: 0, col: 1, expected: "a", typed: "b", at: 1 }],
      }),
      attempt({ accuracy: 1, cpm: 500, activeMs: 25_000, hints: hint }),
      attempt({
        accuracy: 0.8,
        cpm: 400,
        completed: false,
        activeMs: 10_000,
        contentHash: "h1",
      }),
    ];
    const s = snippetStats(list, "h1");
    expect(s.attempts).toBe(3);
    expect(s.completed).toBe(2);
    expect(s.bestAccuracy).toBe(1);
    expect(s.lastAccuracy).toBe(0.8);
    expect(s.avgAccuracy).toBeCloseTo(0.9);
    expect(s.recentAccuracy).toBeCloseTo(0.9);
    // speed only from finished attempts (the third was submitted part-way)
    expect([s.bestCpm, s.lastCpm, s.avgCpm]).toEqual([500, 500, 400]);
    expect(s.bestTimeMs).toBe(25_000);
    expect(s.mistakeRate).toBeCloseTo((1 / 600) * 100);
    expect(s.hintRate).toBeCloseTo(1 / 3);
    expect(s.changedSinceLast).toBe(false);
    expect(snippetStats(list, "h2").changedSinceLast).toBe(true);
  });

  it("trend over the last 5 completed attempts", () => {
    expect(trendOf([300, 310])).toBeNull();
    expect(trendOf([300, 350, 400])).toBe("improving");
    expect(trendOf([400, 350, 300])).toBe("declining");
    expect(trendOf([400, 402, 398, 401])).toBe("flat");
    expect(trendOf([100, 100, 300, 310, 320, 330, 340])).toBe("improving");
  });

  it("groups by snippet, oldest first", () => {
    const a = attempt({
      snippetId: "x",
      finishedAt: "2026-01-02T00:00:00.000Z",
    });
    const b = attempt({
      snippetId: "x",
      finishedAt: "2026-01-01T00:00:00.000Z",
    });
    const c = attempt({ snippetId: "y" });
    const g = groupBySnippet([a, b, c]);
    expect(g.get("x")!.map((t) => t.id)).toEqual([b.id, a.id]);
    expect(g.get("y")).toHaveLength(1);
  });

  it("compares against earlier attempts", () => {
    expect(comparison([])).toBeNull();
    expect(
      comparison([
        attempt({ cpm: 300, accuracy: 0.9 }),
        attempt({ cpm: 500, accuracy: 1 }),
      ]),
    ).toEqual({
      bestCpm: 500,
      avgCpm: 400,
      bestAccuracy: 1,
      avgAccuracy: 0.95,
    });
  });
});

describe("weakness score", () => {
  const now = Date.parse("2026-02-01T00:00:00.000Z");
  const stats = (over: Partial<AttemptRecord>[]) =>
    snippetStats(
      over.map((o) =>
        attempt({ finishedAt: "2026-02-01T00:00:00.000Z", ...o }),
      ),
      "h1",
    );

  it("is 0 for a mastered, accurate, fluent, fresh snippet", () => {
    const s = stats([{ fadeLevel: 3 }, { fadeLevel: 3 }]);
    expect(weaknessScore(s, now)).toBe(0);
  });

  it("each part saturates at its documented threshold", () => {
    const s = stats([
      {
        accuracy: 0.8,
        finishedAt: "2026-01-01T00:00:00.000Z",
        hesitations: Array.from({ length: 10 }, () => ({
          line: 0,
          col: 0,
          ms: 3000,
        })),
      },
    ]);
    const parts = weaknessParts(s, now);
    for (const value of Object.values(parts)) expect(value).toBeCloseTo(1);
    expect(weaknessScore(s, now)).toBeCloseTo(1);
  });

  it("orders weaker above stronger; never practised sits in between", () => {
    const strong = weaknessScore(
      stats([{ fadeLevel: 2 }, { fadeLevel: 2 }]),
      now,
    );
    const weak = weaknessScore(
      stats([{ accuracy: 0.7 }, { accuracy: 0.75 }]),
      now,
    );
    expect(weak).toBeGreaterThan(NEVER_PRACTISED_WEAKNESS);
    expect(strong).toBeLessThan(NEVER_PRACTISED_WEAKNESS);
    expect(weaknessScore(null, now)).toBe(NEVER_PRACTISED_WEAKNESS);
  });
});

describe("heatmap", () => {
  it("marks errors, hesitations and hints at their target positions", () => {
    const rows = heatmap("ab\ncd", {
      errors: [{ line: 0, col: 1, expected: "b", typed: "x", at: 5 }],
      hesitations: [
        { line: 1, col: 0, ms: 2500 },
        { line: 0, col: 1, ms: 3000 },
      ],
      hints: [{ line: 1, col: 9, kind: "line" }],
    });
    expect(rows.map((r) => r.map((c) => c.ch).join(""))).toEqual([
      "ab⏎",
      "cd⏎",
    ]);
    expect(rows[0]![1]!.marks).toEqual(["error", "hesitation"]);
    expect(rows[1]![0]!.marks).toEqual(["hesitation"]);
    // past the line end: the Enter cell
    expect(rows[1]![2]!.marks).toEqual(["hint"]);
    expect(rows[0]![1]!.detail[0]).toContain('typed "x"');
  });
});

describe("session summary", () => {
  it("totals, the weakest attempt and mastery changes", () => {
    const list = [
      attempt({ snippetId: "a", accuracy: 1, cpm: 300, activeMs: 1000 }),
      attempt({
        snippetId: "b",
        accuracy: 0.8,
        cpm: 200,
        activeMs: 2000,
        errors: [{ line: 0, col: 0, expected: "a", typed: "b", at: 1 }],
      }),
      attempt({
        snippetId: "a",
        accuracy: 0.9,
        cpm: 400,
        activeMs: 3000,
        completed: false,
      }),
    ];
    const s = summarizeSession(
      list,
      new Map([["a", -1]]),
      new Map([
        ["a", 0],
        ["b", -1],
      ]),
    );
    expect(s).toMatchObject({
      attempts: 3,
      completed: 2,
      activeMs: 6000,
      avgCpm: 300,
      errors: 1,
    });
    expect(s.avgAccuracy).toBeCloseTo(0.9);
    expect(s.weakest).toEqual({ snippetId: "b", accuracy: 0.8, cpm: 200 });
    expect(s.masteryChanges).toEqual([{ snippetId: "a", from: -1, to: 0 }]);
  });
});
