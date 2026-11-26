import { describe, expect, it } from "vitest";
import {
  fadeHiddenLines,
  isOutlineLine,
  isTrivialLine,
  LEVEL1_SHARE,
} from "./fade.ts";
import { ghostMask, maskKey } from "./ghost.ts";
import { nextTokenRange, restOfLineRange } from "./hints.ts";
import { MetricsRecorder } from "./metrics.ts";
import { offsetToPos } from "./text.ts";

const CODE = [
  "def two_sum(nums: list[int], target: int) -> list[int]:",
  "    seen = {}",
  "    for i, x in enumerate(nums):",
  "        need = target - x",
  "        if need in seen:",
  "            return [seen[need], i]",
  "        seen[x] = i",
  "    return []",
].join("\n");

describe("fade masks", () => {
  it("level 0 hides nothing, level 3 hides every non-blank line", () => {
    expect(fadeHiddenLines(CODE, 0, 1).every((h) => !h)).toBe(true);
    expect(fadeHiddenLines("a = 1\n\nb = 2", 3, 1)).toEqual([
      true,
      false,
      true,
    ]);
  });

  it("level 1 hides ~35% of non-trivial lines, never the first, reproducibly", () => {
    const lines = CODE.split("\n");
    const candidates = lines.filter(
      (l, i) => i > 0 && !isTrivialLine(l),
    ).length;
    for (let seed = 1; seed <= 50; seed++) {
      const hidden = fadeHiddenLines(CODE, 1, seed);
      expect(hidden[0]).toBe(false);
      expect(hidden.filter(Boolean).length).toBe(
        Math.round(candidates * LEVEL1_SHARE),
      );
      hidden.forEach((h, i) => {
        if (h) expect(isTrivialLine(lines[i]!)).toBe(false);
      });
      expect(fadeHiddenLines(CODE, 1, seed)).toEqual(hidden);
    }
    const patterns = new Set(
      Array.from({ length: 20 }, (_, s) =>
        fadeHiddenLines(CODE, 1, s + 1).join(),
      ),
    );
    expect(patterns.size).toBeGreaterThan(1);
  });

  it("level 2 keeps the outline: definitions and control-flow headers", () => {
    expect(fadeHiddenLines(CODE, 2, 1)).toEqual([
      false,
      true,
      false,
      true,
      false,
      false,
      true,
      false,
    ]);
    for (const l of [
      "elif x:",
      "else:",
      "try:",
      "except E:",
      "finally:",
      "with f:",
      "while x:",
      "class A:",
      "@cache",
      "async def f():",
    ]) {
      expect(isOutlineLine(l), l).toBe(true);
    }
    expect(isOutlineLine("x = 1")).toBe(false);
  });

  it("trivial lines", () => {
    for (const l of [")", "    ]", "):", "else:", "pass", "x"])
      expect(isTrivialLine(l), l).toBe(true);
    expect(isTrivialLine("x = 1")).toBe(false);
  });
});

describe("hints", () => {
  const T = "res = heapq.heappop(heap)\nif d > dist[u]:\n    continue";
  it("next token: identifier, symbol, operator; skips whitespace and line breaks", () => {
    expect(nextTokenRange(T, 0)).toEqual({ start: 0, end: 3 });
    expect(nextTokenRange(T, 3)).toEqual({ start: 4, end: 5 });
    expect(nextTokenRange(T, 6)).toEqual({ start: 6, end: 11 });
    expect(nextTokenRange(T, 11)).toEqual({ start: 11, end: 12 });
    expect(nextTokenRange(T, 25)).toEqual({ start: 26, end: 28 });
    expect(nextTokenRange("a >= b", 1)).toEqual({ start: 2, end: 4 });
    expect(nextTokenRange("x = 3.14", 3)).toEqual({ start: 4, end: 8 });
    expect(nextTokenRange("done", 4)).toBeNull();
  });
  it("rest of line, or the next line's text at a line end", () => {
    expect(restOfLineRange(T, 6)).toEqual({ start: 6, end: 25 });
    expect(restOfLineRange(T, 25)).toEqual({ start: 26, end: 41 });
    expect(restOfLineRange(T, 42)).toEqual({ start: 46, end: 54 });
    expect(restOfLineRange(T, T.length)).toBeNull();
  });
});

describe("ghost mask", () => {
  const targetLines = ["def f():", "    if x:", "        return 1"];
  const base = {
    targetLines,
    fadeHidden: [false, false, false],
    revealed: [],
    showShape: false,
  };

  it("hides typed columns and leaves the rest visible", () => {
    const m = ghostMask({
      ...base,
      docLines: ["def f():", "    if"],
      cursor: { line: 1, col: 6 },
    });
    expect(m.map((l) => l.typedCols)).toEqual([8, 6, 0]);
  });

  it("pending indentation deeper than the target only covers the target indent", () => {
    const m = ghostMask({
      ...base,
      docLines: ["def f():", "        "],
      cursor: { line: 1, col: 8 },
    });
    expect(m[1]!.typedCols).toBe(4);
  });

  it("faded lines, shape bars and hint reveals", () => {
    const m = ghostMask({
      ...base,
      docLines: [""],
      cursor: { line: 0, col: 0 },
      fadeHidden: [false, true, true],
      showShape: true,
      revealed: [{ start: 13, end: 15 }],
    });
    expect(m[0]!.faded).toBe(false);
    expect(m[1]).toMatchObject({
      faded: true,
      shape: true,
      revealed: [[4, 6]],
    });
    expect(maskKey(m[1]!)).not.toBe(maskKey(m[2]!));
  });
});

describe("metrics", () => {
  const opts = {
    effectiveChars: 60,
    targetLines: 3,
    idleMs: 10_000,
    hesitationMs: 2_000,
  };

  it("times from the first key, CPM/WPM/accuracy", () => {
    const m = new MetricsRecorder(opts);
    m.key(1000, 0, 0);
    m.content(true);
    for (let i = 1; i <= 9; i++) {
      m.key(1000 + i * 1000, 0, i);
      m.content(i !== 5);
    }
    const s = m.snapshot();
    expect(s.activeMs).toBe(9000);
    expect(s.cpm).toBeCloseTo(60 / (9000 / 60000));
    expect(s.wpm).toBeCloseTo(s.cpm / 5);
    expect(s.accuracy).toBeCloseTo(9 / 10);
    expect(s.keystrokes).toBe(10);
  });

  it("caps idle gaps and records hesitations with positions", () => {
    const m = new MetricsRecorder(opts);
    m.key(0, 0, 0);
    m.key(2500, 1, 4);
    m.key(60_000, 2, 8);
    const s = m.snapshot();
    expect(s.activeMs).toBe(2500 + 10_000);
    expect(s.hesitations).toEqual([
      { line: 1, col: 4, ms: 2500 },
      { line: 2, col: 8, ms: 57_500 },
    ]);
    expect(s.timePerLine).toEqual([0, 2500, 10_000]);
  });

  it("pauses on blur and resumes on the next key", () => {
    const m = new MetricsRecorder(opts);
    m.key(0, 0, 0);
    m.key(1000, 0, 1);
    m.blur(1500);
    expect(m.elapsed(9000)).toBe(1500);
    m.key(20_000, 0, 2);
    m.key(21_000, 0, 3);
    expect(m.snapshot().activeMs).toBe(2500);
    expect(m.snapshot().hesitations).toEqual([]);
  });

  it("errors are timestamped from the start; backspaces, hints and pastes are counted", () => {
    const m = new MetricsRecorder(opts);
    m.key(500, 0, 0);
    m.error(1700, { line: 0, col: 3, expected: "x", typed: "y" });
    m.backspace();
    m.hint({ line: 1, col: 0, kind: "token" });
    m.paste();
    const s = m.snapshot();
    expect(s.errors).toEqual([
      { line: 0, col: 3, expected: "x", typed: "y", at: 1200 },
    ]);
    expect([s.backspaces, s.hints.length, s.pasteAttempts]).toEqual([1, 1, 1]);
    expect(new MetricsRecorder(opts).snapshot().accuracy).toBe(1);
  });
  it("a submit part-way is timed on what was typed, not the whole snippet", () => {
    const m = new MetricsRecorder(opts);
    m.key(1000, 0, 0);
    m.content(true);
    m.key(61_000, 0, 1);
    m.content(true);
    // 10 s of active time (idle gaps cap at idleMs), 5 of 60 characters typed
    const s = m.snapshot(5);
    expect(s.effectiveChars).toBe(5);
    expect(s.cpm).toBeCloseTo(5 / (s.activeMs / 60000));
    expect(m.snapshot().cpm).toBeCloseTo(60 / (s.activeMs / 60000));
  });
});

describe("offsetToPos", () => {
  it("maps offsets to line/col", () => {
    const lines = ["ab", "", "cde"];
    expect(offsetToPos(lines, 0)).toEqual({ line: 0, col: 0 });
    expect(offsetToPos(lines, 2)).toEqual({ line: 0, col: 2 });
    expect(offsetToPos(lines, 3)).toEqual({ line: 1, col: 0 });
    expect(offsetToPos(lines, 6)).toEqual({ line: 2, col: 2 });
    expect(offsetToPos(lines, 99)).toEqual({ line: 2, col: 3 });
  });
});
