import { describe, expect, it } from "vitest";
import type { AttemptRecord } from "../data/schema.ts";
import {
  attemptLineScores,
  expandToBlocks,
  hasStrugglingLines,
  lineScores,
  middleWindow,
  worstLines,
  worstWindow,
} from "./worst-lines.ts";

const TARGET = [
  "def f(xs):", // 0
  "    total = 0", // 1
  "    best = 0", // 2
  "    for x in xs:", // 3
  "        total += x", // 4
  "        if total > best:", // 5
  "            best = total", // 6
  "        if total < 0:", // 7
  "            total = 0", // 8
  "    seen = set()", // 9
  "    for x in xs:", // 10
  "        seen.add(x)", // 11
  "    return best", // 12
].join("\n");
const SNIPPET = { target: TARGET, prefill: "", hash: "h" };
const NOW = Date.parse("2026-11-27T12:00:00Z");

type A = Parameters<typeof attemptLineScores>[2];
function attempt(over: Partial<A> & { daysAgo?: number } = {}): A {
  const { daysAgo = 0, ...rest } = over;
  return {
    errors: [],
    hesitations: [],
    hints: [],
    timePerLine: TARGET.split("\n").map((l) => (l.trim().length + 1) * 100),
    usedPrefill: true,
    contentHash: "h",
    finishedAt: new Date(NOW - daysAgo * 86_400_000).toISOString(),
    ...rest,
  };
}
const err = (line: number) => ({
  line,
  col: 0,
  expected: "x",
  typed: "y",
  at: 0,
});

describe("worst lines (P2-2)", () => {
  it("scores errors, hesitations, hints and slow lines", () => {
    const s = attemptLineScores(TARGET, "", {
      ...attempt(),
      errors: [err(4), err(4)],
      hesitations: [{ line: 5, col: 0, ms: 3000 }],
      hints: [{ line: 6, col: 0, kind: "token" }],
    });
    expect(s[4]).toBe(4);
    expect(s[5]).toBe(1);
    expect(s[6]).toBe(1.5);
    expect(s[0]).toBe(0);
    // a line typed at 3x the median speed per character scores 2
    const slow = attempt();
    slow.timePerLine[9] = slow.timePerLine[9]! * 3;
    expect(attemptLineScores(TARGET, "", slow)[9]).toBeCloseTo(2);
  });

  it("recent attempts weigh more; other versions of the text are ignored", () => {
    const old = attempt({ errors: [err(1)], daysAgo: 28 });
    const recent = attempt({ errors: [err(11)] });
    const changed = attempt({ errors: [err(2)], contentHash: "old" });
    const s = lineScores(SNIPPET, [old, recent, changed], { now: NOW });
    expect(s[11]!).toBeGreaterThan(s[1]! * 10);
    expect(s[2]).toBe(0);
  });

  it("prefill-off attempts are shifted onto the target lines", () => {
    const s = attemptLineScores(
      "    a = 1\n    b = 2",
      "def f():",
      attempt({ usedPrefill: false, errors: [err(2)], timePerLine: [] }),
    );
    expect(s).toEqual([0, 2]);
  });

  it("picks the window rising most above average, not just the longest", () => {
    const scores = TARGET.split("\n").map(() => 0.1);
    scores[5] = 3;
    scores[6] = 2;
    scores[7] = 3;
    const w = worstWindow(TARGET, scores)!;
    expect(w.first).toBeGreaterThanOrEqual(4);
    expect(w.last).toBeLessThanOrEqual(8);
    expect(w.last - w.first + 1).toBeGreaterThanOrEqual(3);
    expect(w.last - w.first + 1).toBeLessThanOrEqual(12);
  });

  it("is always 3 to 12 lines before widening, and null without any struggle", () => {
    expect(
      worstWindow(
        TARGET,
        TARGET.split("\n").map(() => 0),
      ),
    ).toBe(null);
    const long = Array.from({ length: 40 }, (_, i) => `x${i} = ${i}`).join(
      "\n",
    );
    const scores = long.split("\n").map(() => 5);
    const w = worstWindow(long, scores)!;
    expect(w.last - w.first + 1).toBeLessThanOrEqual(12);
  });

  it("widens to whole statements and takes a header's body along", () => {
    const t = [
      "x = f(",
      "    1,",
      "    2,",
      ")",
      "for y in x:",
      "    g(y)",
      "z = 3",
    ].join("\n");
    // starts inside the call, ends on a header
    expect(expandToBlocks(t, 2, 4)).toEqual({ first: 0, last: 5 });
    expect(expandToBlocks(TARGET, 3, 3)).toEqual({ first: 3, last: 8 });
  });

  it("no history: the latest attempt's heatmap, else the middle", () => {
    const latest = attempt({ errors: [err(11), err(11), err(12)] });
    const w = worstLines(SNIPPET, [], { now: NOW, latest });
    expect(w.first).toBeLessThanOrEqual(11);
    expect(w.last).toBeGreaterThanOrEqual(11);
    expect(worstLines(SNIPPET, [], { now: NOW })).toEqual(middleWindow(TARGET));
  });

  it("struggling lines: any line at or above the threshold", () => {
    expect(hasStrugglingLines([0, 0.5, 0.99])).toBe(false);
    expect(hasStrugglingLines([0, 1])).toBe(true);
  });

  it("ignores symbol drills", () => {
    const drill = {
      ...attempt({ errors: [err(4)] }),
      mode: "symbol-drill",
    } as A & Pick<AttemptRecord, "mode">;
    expect(
      lineScores(SNIPPET, [drill], { now: NOW }).every((s) => s === 0),
    ).toBe(true);
  });

  it("ignores attempts typed as an accepted alternative (their lines differ)", () => {
    const typedAlt = attempt({ errors: [err(4)], alt: 1 });
    expect(
      lineScores(SNIPPET, [typedAlt], { now: NOW }).every((s) => s === 0),
    ).toBe(true);
    const canonical = attempt({ errors: [err(4)] });
    expect(lineScores(SNIPPET, [canonical, typedAlt], { now: NOW })[4]).toBe(
      lineScores(SNIPPET, [canonical], { now: NOW })[4],
    );
  });
});
