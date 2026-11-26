import { describe, expect, it } from "vitest";
import type { SnippetStats } from "../practice/stats.ts";
import {
  DEFAULT_SETUP,
  matches,
  pathFacets,
  selectSnippets,
  sortSnippets,
  SORTS,
  type FilterEnv,
  type PracticeFilters,
  type SnippetContext,
} from "./filters.ts";
import type { IndexedSnippet } from "./types.ts";

let order = 0;
function snip(id: string, over: Partial<IndexedSnippet> = {}): IndexedSnippet {
  return {
    id,
    fileId: id,
    itemId: null,
    title: id.toUpperCase(),
    kind: "algorithm",
    topics: ["array"],
    patterns: [],
    structures: [],
    difficulty: "easy",
    sources: ["core"],
    tags: [],
    leetcode: null,
    complexity: null,
    prompt: null,
    notes: null,
    variantOf: null,
    related: [],
    category: "algorithms",
    path: "algorithms",
    file: `algorithms/${id}.py`,
    prefill: "",
    target: "x = 1",
    typedLines: 1,
    chars: 5,
    effectiveChars: 5,
    hasPrefill: false,
    hash: "h",
    startLine: 1,
    order: order++,
    mtime: 0,
    absPath: "",
    ...over,
  };
}

const NOW = Date.parse("2026-11-26T12:00:00Z");
function stats(over: Partial<SnippetStats> = {}): SnippetStats {
  return {
    attempts: 3,
    completed: 3,
    bestAccuracy: 1,
    lastAccuracy: 0.9,
    avgAccuracy: 0.95,
    recentAccuracy: 0.95,
    bestCpm: 400,
    lastCpm: 350,
    avgCpm: 370,
    bestTimeMs: 30_000,
    lastPractisedAt: NOW - 2 * 86_400_000,
    trend: "flat",
    mistakeRate: 1,
    hesitationRate: 0,
    hintRate: 0,
    mastered: 0,
    changedSinceLast: false,
    ...over,
  };
}

const A = snip("a", { kind: "algorithm", topics: ["graph", "heap"], difficulty: "medium", path: "algorithms/graph", sources: ["core"] });
const B = snip("b", { kind: "problem", topics: ["array"], difficulty: "hard", leetcode: { id: 42, slug: "x" }, prompt: "Bars of rain", hasPrefill: true, prefill: "class Solution:", category: "problems", path: "problems", sources: ["neetcode-150"], typedLines: 14, effectiveChars: 300 });
const C = snip("c", { kind: "idiom", topics: ["heap"], tags: ["gotcha"], target: "heapq.heappush(h, x)", notes: "min-heap", category: "python", path: "python", typedLines: 3, effectiveChars: 40 });
const D = snip("d", { kind: "algorithm", topics: ["graph"], variantOf: "a", difficulty: "hard", path: "algorithms/graph" });
const ALL = [A, B, C, D];

function env(ctx: Partial<Record<string, Partial<SnippetContext>>> = {}): FilterEnv {
  return {
    now: NOW,
    context: (s) => ({
      stats: null,
      starred: false,
      flagged: false,
      hidden: false,
      hasVariants: s.id === "a" || s.id === "d",
      ...ctx[s.id],
    }),
  };
}

const ids = (f: PracticeFilters, e = env()) => ALL.filter((s) => matches(s, f, e)).map((s) => s.id);
const chips = (values: Record<string, "include" | "exclude">, mode: "any" | "all" = "any") => ({ values, mode });

describe("content filters", () => {
  it("no filters match everything (except hidden)", () => {
    expect(ids({})).toEqual(["a", "b", "c", "d"]);
  });
  it("kind: include and exclude", () => {
    expect(ids({ kinds: chips({ algorithm: "include" }) })).toEqual(["a", "d"]);
    expect(ids({ kinds: chips({ algorithm: "exclude" }) })).toEqual(["b", "c"]);
  });
  it("folder path, including parent folders", () => {
    expect(pathFacets("algorithms/graph")).toEqual(["algorithms", "algorithms/graph"]);
    expect(ids({ paths: chips({ algorithms: "include" }) })).toEqual(["a", "d"]);
    expect(ids({ paths: chips({ "algorithms/graph": "exclude" }) })).toEqual(["b", "c"]);
  });
  it("topics: any vs all, plus exclusion", () => {
    expect(ids({ topics: chips({ graph: "include", heap: "include" }) })).toEqual(["a", "c", "d"]);
    expect(ids({ topics: chips({ graph: "include", heap: "include" }, "all") })).toEqual(["a"]);
    expect(ids({ topics: chips({ heap: "include", graph: "exclude" }) })).toEqual(["c"]);
  });
  it("patterns, structures, tags, sources", () => {
    const S = [snip("p", { patterns: ["two-pointers"], structures: ["deque"], tags: ["fav"], sources: ["blind-75"] })];
    const m = (f: PracticeFilters) => S.filter((s) => matches(s, f, env())).length;
    expect(m({ patterns: chips({ "two-pointers": "include" }) })).toBe(1);
    expect(m({ patterns: chips({ bfs: "include" }) })).toBe(0);
    expect(m({ structures: chips({ deque: "exclude" }) })).toBe(0);
    expect(m({ tags: chips({ fav: "include" }) })).toBe(1);
    expect(m({ sources: chips({ "blind-75": "include" }) })).toBe(1);
    expect(ids({ sources: chips({ "neetcode-150": "include" }) })).toEqual(["b"]);
  });
  it("difficulty", () => {
    expect(ids({ difficulty: chips({ hard: "include" }) })).toEqual(["b", "d"]);
    expect(ids({ difficulty: chips({ easy: "include", medium: "include" }) })).toEqual(["a", "c"]);
  });
  it("problem number range (only problems have one)", () => {
    expect(ids({ problemNumber: { min: 40, max: 50 } })).toEqual(["b"]);
    expect(ids({ problemNumber: { min: 43 } })).toEqual([]);
  });
  it("length in typed lines or characters", () => {
    expect(ids({ typedLines: { min: 2 } })).toEqual(["b", "c"]);
    expect(ids({ chars: { max: 40 } })).toEqual(["a", "c", "d"]);
  });
  it("has prompt / prefill / variants", () => {
    expect(ids({ hasPrompt: "yes" })).toEqual(["b"]);
    expect(ids({ hasPrefill: "no" })).toEqual(["a", "c", "d"]);
    expect(ids({ hasVariants: "yes" })).toEqual(["a", "d"]);
  });
  it("text search covers title, prompt, notes and code", () => {
    expect(ids({ text: "heapq" })).toEqual(["c"]);
    expect(ids({ text: "MIN-HEAP" })).toEqual(["c"]);
    expect(ids({ text: "rain" })).toEqual(["b"]);
    expect(ids({ text: "class solution" })).toEqual(["b"]);
    expect(ids({ text: "  " })).toEqual(["a", "b", "c", "d"]);
  });
  it("specific snippets", () => {
    expect(ids({ ids: ["d", "b"] })).toEqual(["b", "d"]);
  });
});

describe("history filters", () => {
  const e = env({
    a: { stats: stats({ attempts: 5, bestAccuracy: 1, lastAccuracy: 0.8, avgAccuracy: 0.9, bestCpm: 500, lastCpm: 450, bestTimeMs: 20_000, trend: "improving", mistakeRate: 3, hintRate: 0.5, mastered: 2, lastPractisedAt: NOW - 10 * 86_400_000, changedSinceLast: true }), starred: true },
    b: { stats: stats({ attempts: 1, bestAccuracy: 0.7, lastAccuracy: 0.7, avgAccuracy: 0.7, bestCpm: 200, lastCpm: 200, bestTimeMs: null, trend: null, mistakeRate: 8, hintRate: 2, mastered: -1, lastPractisedAt: NOW - 3600_000 }), flagged: true },
    c: { hidden: true },
  });
  it("never practised / practised", () => {
    expect(ids({ practised: "never" }, e)).toEqual(["d"]);
    expect(ids({ practised: "practised" }, e)).toEqual(["a", "b"]);
  });
  it("last practised before/after a date, or more than N days ago", () => {
    expect(ids({ lastPractised: { olderThanDays: 7 } }, e)).toEqual(["a", "d"]);
    expect(ids({ lastPractised: { after: "2026-11-20" } }, e)).toEqual(["b"]);
    expect(ids({ lastPractised: { before: "2026-11-20" } }, e)).toEqual(["a"]);
  });
  it("attempts, accuracy, CPM and best time ranges", () => {
    expect(ids({ attempts: { min: 2 } }, e)).toEqual(["a"]);
    expect(ids({ attempts: { max: 0 } }, e)).toEqual(["d"]);
    expect(ids({ bestAccuracy: { min: 90 } }, e)).toEqual(["a"]);
    expect(ids({ lastAccuracy: { max: 75 } }, e)).toEqual(["b"]);
    expect(ids({ avgAccuracy: { min: 85, max: 95 } }, e)).toEqual(["a"]);
    expect(ids({ bestCpm: { min: 300 } }, e)).toEqual(["a"]);
    expect(ids({ lastCpm: { max: 300 } }, e)).toEqual(["b"]);
    expect(ids({ bestTimeSec: { max: 25 } }, e)).toEqual(["a"]);
  });
  it("trend, mistake rate, hint usage", () => {
    expect(ids({ trend: chips({ improving: "include" }) }, e)).toEqual(["a"]);
    expect(ids({ mistakeRate: { min: 5 } }, e)).toEqual(["b"]);
    expect(ids({ hintRate: { max: 1 } }, e)).toEqual(["a"]);
  });
  it("mastered level (none = never mastered or never practised)", () => {
    expect(ids({ mastered: chips({ "2": "include" }) }, e)).toEqual(["a"]);
    expect(ids({ mastered: chips({ none: "include" }) }, e)).toEqual(["b", "d"]);
  });
  it("starred, flagged, hidden (hidden only when asked)", () => {
    expect(ids({ starred: "yes" }, e)).toEqual(["a"]);
    expect(ids({ flagged: "yes" }, e)).toEqual(["b"]);
    expect(ids({}, e)).toEqual(["a", "b", "d"]);
    expect(ids({ hidden: "yes" }, e)).toEqual(["c"]);
    expect(ids({ hidden: "any" }, e)).toEqual(["a", "b", "c", "d"]);
    expect(ids({ ids: ["c"] }, e)).toEqual(["c"]);
  });
  it("changed since the last attempt", () => {
    expect(ids({ changedSinceLast: "yes" }, e)).toEqual(["a"]);
  });
});

describe("sorting", () => {
  const e = env({
    a: { stats: stats({ lastPractisedAt: NOW - 5_000, mastered: 3, recentAccuracy: 1 }) },
    b: { stats: stats({ lastPractisedAt: NOW - 50_000_000, mastered: -1, recentAccuracy: 0.7 }) },
  });
  const sorted = (key: (typeof SORTS)[number], seed = 1) => sortSnippets(ALL, key, e, seed).map((s) => s.id);
  it("every sort returns every snippet once", () => {
    for (const key of SORTS) expect([...sorted(key)].sort()).toEqual(["a", "b", "c", "d"]);
  });
  it("curriculum, alphabetical, difficulty, length", () => {
    expect(sorted("curriculum")).toEqual(["a", "b", "c", "d"]);
    expect(sortSnippets([D, C, B, A], "alphabetical", e, 1).map((s) => s.id)).toEqual(["a", "b", "c", "d"]);
    expect(sorted("difficulty")).toEqual(["c", "a", "b", "d"]);
    expect(sorted("shortest")).toEqual(["a", "d", "c", "b"]);
    expect(sorted("longest")[0]).toBe("b");
  });
  it("weakest first, least recent, never practised first", () => {
    expect(sorted("weakest")[0]).toBe("b");
    expect(sorted("weakest").at(-1)).toBe("a");
    expect(sorted("least-recent")).toEqual(["c", "d", "b", "a"]);
    expect(sorted("never-first")).toEqual(["c", "d", "a", "b"]);
  });
  it("random and weighted random are seeded", () => {
    expect(sorted("random", 7)).toEqual(sorted("random", 7));
    const orders = new Set(Array.from({ length: 20 }, (_, i) => sorted("random", i).join()));
    expect(orders.size).toBeGreaterThan(3);
    // weak b comes first far more often than strong a
    let bFirst = 0;
    let aFirst = 0;
    for (let seed = 0; seed < 400; seed++) {
      const first = sorted("weighted-random", seed)[0];
      if (first === "b") bFirst++;
      if (first === "a") aFirst++;
    }
    expect(bFirst).toBeGreaterThan(aFirst * 3);
  });
});

describe("selectSnippets", () => {
  it("filters, sorts and cuts to the session size", () => {
    const setup = { ...DEFAULT_SETUP, filters: { kinds: chips({ idiom: "exclude" }) }, sort: "longest" as const, session: { ...DEFAULT_SETUP.session, size: { kind: "count" as const, n: 2 } } };
    const r = selectSnippets(ALL, setup, env());
    expect(r.matching.map((s) => s.id)).toEqual(["b", "a", "d"]);
    expect(r.queue).toEqual(["b", "a"]);
    expect(selectSnippets(ALL, { ...setup, session: { ...setup.session, size: { kind: "all" } } }, env()).queue).toHaveLength(3);
    expect(selectSnippets(ALL, { ...setup, session: { ...setup.session, size: { kind: "minutes", n: 5 } } }, env()).queue).toHaveLength(3);
  });
});
