import { describe, expect, it } from "vitest";
import {
  DRILL_TEMPLATES,
  GENERAL_SYMBOLS,
  fragments,
  planDrill,
} from "./symbol-drill.ts";
import { weakSymbols } from "./weak-symbols.ts";

const NOW = Date.parse("2026-11-27T12:00:00Z");
const DAY = 86_400_000;
const TARGET = "x = dp[i - 1][j]\nif x != -1:\n    res.append(x)";
const SOURCES = (id: string) =>
  id === "s" ? { target: TARGET, prefill: "" } : undefined;

type A = Parameters<typeof weakSymbols>[0][number];
function attempt(errors: [number, number, string][], daysAgo = 0): A {
  return {
    snippetId: "s",
    usedPrefill: true,
    finishedAt: new Date(NOW - daysAgo * DAY).toISOString(),
    errors: errors.map(([line, col, expected]) => ({
      line,
      col,
      expected,
      typed: "?",
      at: 0,
    })),
  };
}

describe("weak symbols (P2-4.2)", () => {
  it("counts occurrences and errors per character and bigram", () => {
    // "[" at line 0 col 6 (after "p"), "-" at line 1 col 8 (after " ")
    const w = weakSymbols(
      [attempt([[0, 6, "["]]), attempt([[1, 8, "-"]])],
      SOURCES,
      {
        now: NOW,
      },
    );
    const bracket = w.chars.find((c) => c.symbol === "[")!;
    // "[" occurs twice per attempt (dp[ and ][), two attempts
    expect(bracket.occurrences).toBeCloseTo(4);
    expect(bracket.errors).toBeCloseTo(1);
    expect(w.bigrams.find((b) => b.symbol === "p[")!.errors).toBeCloseTo(1);
    // the minus after a space: no bigram with indentation, but " -" exists
    expect(w.bigrams.find((b) => b.symbol === " -")!.errors).toBeCloseTo(1);
    expect(w.chars[0]!.symbol === "[" || w.chars[0]!.symbol === "-").toBe(true);
    expect(w.chars[0]!.snippets).toEqual(["s"]);
  });

  it("smoothing keeps a rare slip below a frequent one", () => {
    // ":" occurs once per attempt, "x" three times; one error each, over 10 attempts
    const list = [
      attempt([[1, 9, ":"]]),
      ...Array.from({ length: 9 }, () => attempt([[0, 0, "x"]])),
    ];
    const w = weakSymbols(list, SOURCES, { now: NOW });
    const colon = w.chars.find((c) => c.symbol === ":")!;
    const x = w.chars.find((c) => c.symbol === "x")!;
    // raw rates: ":" 1/10 = 0.1, "x" 9/30 = 0.3; smoothed keeps the order
    expect(x.rate).toBeGreaterThan(colon.rate);
    // and the smoothed rate lies between the raw rate and the overall rate
    expect(colon.rate).toBeGreaterThan(Math.min(0.1, w.overall));
    expect(colon.rate).toBeLessThan(Math.max(0.1, w.overall));
  });

  it("recent attempts weigh more (half-life), and the trend compares two-week windows", () => {
    const old = Array.from({ length: 4 }, () => attempt([[0, 0, "x"]], 20));
    const fresh = Array.from({ length: 4 }, () => attempt([], 1));
    const w = weakSymbols([...old, ...fresh], SOURCES, { now: NOW });
    const x = w.chars.find((c) => c.symbol === "x")!;
    expect(x.errors).toBeCloseTo(4 * Math.pow(0.5, 20 / 14));
    expect(x.trend).toBe("better");
    expect(x.series).toHaveLength(8);
  });

  it("typed characters counted for the drill fallback", () => {
    const w = weakSymbols([attempt([])], SOURCES, { now: NOW });
    expect(w.typedChars).toBe(TARGET.replace(/\s/g, "").length);
  });

  it("chunks and cloze attempts count only what they typed; drills count their text", () => {
    const chunk = { ...attempt([]), chunk: { startLine: 1, endLine: 1 } };
    expect(weakSymbols([chunk], SOURCES, { now: NOW }).typedChars).toBe(
      "ifx!=-1:".length,
    );
    const drill = {
      ...attempt([]),
      snippetId: "symbol-drill",
      mode: "symbol-drill" as const,
      drill: { text: "a[i]", source: "template" },
    };
    expect(weakSymbols([drill], SOURCES, { now: NOW }).typedChars).toBe(4);
  });
});

describe("symbol drills", () => {
  const snippets = [
    {
      id: "a",
      target: "def f(xs):\n    return sorted(xs, key=lambda p: p[0])",
    },
    { id: "b", target: "    grid[r][c] = 0\n    q.append((r + 1, c))" },
  ];

  it("fragments: lines and bracketed groups of 8..60 characters, balanced", () => {
    const f = fragments(snippets).map((x) => x.text);
    expect(f).toContain("grid[r][c] = 0");
    expect(f).toContain("q.append((r + 1, c))");
    expect(f).toContain("sorted(xs, key=lambda p: p[0])");
    expect(f.every((t) => t.length >= 8 && t.length <= 60)).toBe(true);
  });

  it("below 500 typed characters: the general symbol set, with a note", () => {
    const w = weakSymbols([], () => undefined, { now: NOW });
    const plan = planDrill(w, snippets, {
      count: 10,
      realShare: 0.7,
      k: 8,
      seed: 1,
    });
    expect(plan.note).toMatch(/not enough history/);
    expect(plan.symbols).toEqual(GENERAL_SYMBOLS.slice(0, 8));
    expect(plan.items).toHaveLength(10);
  });

  it("covers every weak symbol with real fragments, mixes in templates, reproducibly", () => {
    const weak = {
      chars: [
        {
          symbol: "[",
          rate: 0.3,
          errors: 3,
          occurrences: 10,
          trend: null,
          series: [],
          snippets: [],
        },
        {
          symbol: "(",
          rate: 0.2,
          errors: 2,
          occurrences: 10,
          trend: null,
          series: [],
          snippets: [],
        },
      ],
      bigrams: [],
      typedChars: 5000,
      overall: 0.05,
    };
    const plan = planDrill(weak, snippets, {
      count: 10,
      realShare: 0.7,
      k: 2,
      seed: 9,
    });
    expect(plan.note).toBe(null);
    expect(plan.symbols).toEqual(["[", "("]);
    expect(plan.items).toHaveLength(10);
    const real = plan.items.filter((i) => i.source !== "template");
    expect(real.some((i) => i.text.includes("["))).toBe(true);
    expect(real.some((i) => i.text.includes("("))).toBe(true);
    const templates = plan.items.filter((i) => i.source === "template");
    expect(templates.length).toBeGreaterThanOrEqual(3);
    for (const t of templates)
      expect(t.text.includes("[") || t.text.includes("(")).toBe(true);
    expect(
      planDrill(weak, snippets, { count: 10, realShare: 0.7, k: 2, seed: 9 }),
    ).toEqual(plan);
  });

  it("every template is balanced (typed standalone)", () => {
    for (const t of DRILL_TEMPLATES) {
      expect(
        fragments([{ id: "t", target: t }]).length > 0 || t.length < 8,
      ).toBe(true);
    }
  });
});
