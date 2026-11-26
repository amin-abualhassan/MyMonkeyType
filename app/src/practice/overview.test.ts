import { describe, expect, it } from "vitest";
import type { AttemptRecord } from "../data/schema.ts";
import {
  calendar,
  charLabel,
  dailySeries,
  localDay,
  masteryByKind,
  missedChars,
  recentAttempts,
  streak,
  totals,
} from "./overview.ts";

const NOW = new Date(2026, 10, 26, 15, 0).getTime(); // Thu 26 Nov 2026, local
const at = (daysAgo: number, hour = 10) =>
  new Date(2026, 10, 26 - daysAgo, hour).toISOString();

function rec(
  o: Partial<AttemptRecord> & { finishedAt: string },
): AttemptRecord {
  return {
    v: 1,
    id: Math.random().toString(36).slice(2, 12),
    snippetId: "s1",
    contentHash: "h",
    sessionId: null,
    startedAt: o.finishedAt,
    completed: true,
    submittedWithMistakes: false,
    mistakesLeft: 0,
    fadeLevel: 0,
    fadeSeed: 1,
    mistakeMode: "strict",
    editorPresetId: "leetcode",
    usedPrefill: true,
    activeMs: 1000,
    effectiveChars: 50,
    cpm: 200,
    wpm: 40,
    keystrokes: 50,
    contentKeystrokes: 50,
    correctKeystrokes: 50,
    accuracy: 1,
    backspaces: 0,
    pasteAttempts: 0,
    errors: [],
    hesitations: [],
    hints: [],
    timePerLine: [],
    ...o,
  };
}

describe("overview", () => {
  const history = [
    rec({ finishedAt: at(0), cpm: 300, accuracy: 0.9, snippetId: "a" }),
    rec({ finishedAt: at(0, 12), cpm: 100, accuracy: 1, snippetId: "b" }),
    rec({ finishedAt: at(1), completed: false, cpm: 50, activeMs: 500 }),
    rec({ finishedAt: at(3), snippetId: "a" }),
  ];

  it("totals and streak", () => {
    expect(totals(history, NOW)).toEqual({
      attempts: 4,
      completed: 3,
      activeMs: 3500,
      chars: 200,
      snippets: 3,
      days: 3,
      streak: 2,
    });
    // today not practised yet: the streak still counts up to yesterday
    expect(streak(new Set([localDay(at(1)), localDay(at(2))]), NOW)).toBe(2);
    expect(streak(new Set([localDay(at(2))]), NOW)).toBe(0);
  });

  it("one point per day, averaging completed attempts only", () => {
    const s = dailySeries(history);
    expect(s.map((p) => p.day)).toEqual([
      localDay(at(3)),
      localDay(at(1)),
      localDay(at(0)),
    ]);
    expect(s[2]).toMatchObject({ attempts: 2, cpm: 200, accuracy: 0.95 });
    expect(s[1]).toMatchObject({ attempts: 1, cpm: null, accuracy: null });
  });

  it("mastery by kind", () => {
    const snippets = [
      { id: "a", kind: "algorithm" },
      { id: "b", kind: "algorithm" },
      { id: "c", kind: "idiom" },
    ];
    const m = masteryByKind(
      snippets,
      (id) => (id === "a" ? 2 : id === "b" ? -1 : null),
      ["algorithm", "idiom", "gotcha"],
    );
    expect(m).toEqual([
      {
        kind: "algorithm",
        total: 2,
        counts: { none: 1, "0": 0, "1": 0, "2": 1, "3": 0 },
      },
      {
        kind: "idiom",
        total: 1,
        counts: { none: 1, "0": 0, "1": 0, "2": 0, "3": 0 },
      },
    ]);
  });

  it("missed characters, most first, with shares", () => {
    const e = (expected: string) => ({
      line: 0,
      col: 0,
      expected,
      typed: "x",
      at: 0,
    });
    const list = missedChars([
      rec({ finishedAt: at(0), errors: [e(")"), e(")"), e("\n")] }),
      rec({ finishedAt: at(1), errors: [e(":")] }),
    ]);
    expect(list).toEqual([
      { char: ")", count: 2, share: 0.5 },
      { char: "\n", count: 1, share: 0.25 },
      { char: ":", count: 1, share: 0.25 },
    ]);
    expect(charLabel("\n")).toBe("⏎");
    expect(charLabel(" ")).toBe("␠");
  });

  it("calendar: weeks of Monday..Sunday ending with today's week", () => {
    const cal = calendar(history, NOW, 4);
    expect(cal).toHaveLength(4);
    for (const col of cal) expect(col).toHaveLength(7);
    const days = cal.flat();
    expect(new Date(days[0]!.day + "T12:00").getDay()).toBe(1); // a Monday
    const today = days.find((d) => d.day === localDay(NOW))!;
    expect(today.count).toBe(2);
    expect(today.future).toBe(false);
    expect(days.filter((d) => d.future)).toHaveLength(3); // Fri, Sat, Sun
    expect(days.reduce((n, d) => n + d.count, 0)).toBe(4);
  });

  it("recent attempts, newest first", () => {
    expect(recentAttempts(history, 2).map((a) => a.finishedAt)).toEqual([
      at(0, 12),
      at(0),
    ]);
  });
});
