import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { DEFAULT_SETUP, SORTS, type ChipFilter, type PracticeSetup, type Range } from "./filters.ts";
import { decodeSetup, encodeSetup, withSetup } from "./setup-url.ts";

const word = fc.constantFrom("graph", "heap", "two-pointers", "algorithms/graph", "neetcode-150", "easy", "hard", "0", "none");
const chips: fc.Arbitrary<ChipFilter> = fc
  .dictionary(word, fc.constantFrom("include" as const, "exclude" as const), { minKeys: 1, maxKeys: 3 })
  .chain((values) => fc.constantFrom("any" as const, "all" as const).map((mode) => ({ values, mode })));
const range: fc.Arbitrary<Range> = fc
  .record({ min: fc.integer({ min: 0, max: 500 }), max: fc.integer({ min: 0, max: 500 }) }, { requiredKeys: [] })
  .filter((r) => r.min !== undefined || r.max !== undefined);
const yesNo = fc.constantFrom("yes" as const, "no" as const);

const setup: fc.Arbitrary<PracticeSetup> = fc.record({
  filters: fc.record(
    {
      kinds: chips,
      paths: chips,
      topics: chips,
      patterns: chips,
      structures: chips,
      tags: chips,
      difficulty: chips,
      sources: chips,
      trend: chips,
      mastered: chips,
      problemNumber: range,
      typedLines: range,
      chars: range,
      attempts: range,
      bestAccuracy: range,
      lastAccuracy: range,
      avgAccuracy: range,
      bestCpm: range,
      lastCpm: range,
      bestTimeSec: range,
      mistakeRate: range,
      hintRate: range,
      hasPrompt: yesNo,
      hasPrefill: yesNo,
      hasVariants: yesNo,
      starred: yesNo,
      flagged: yesNo,
      changedSinceLast: yesNo,
      hidden: fc.constantFrom("yes" as const, "no" as const, "any" as const),
      text: fc.constantFrom("heapq", "a b & c", "x=1?"),
      ids: fc.array(fc.constantFrom("algo.x", "py.heapq.max-heap"), { minLength: 1, maxLength: 2 }),
      practised: fc.constantFrom("never" as const, "practised" as const),
      lastPractised: fc.record(
        { after: fc.constant("2026-11-01"), before: fc.constant("2026-11-20"), olderThanDays: fc.integer({ min: 1, max: 60 }) },
        { requiredKeys: [] },
      ),
    },
    { requiredKeys: [] },
  ),
  sort: fc.constantFrom(...SORTS),
  seed: fc.integer({ min: 0, max: 1000 }),
  session: fc.record({
    size: fc.oneof(
      fc.integer({ min: 1, max: 50 }).map((n) => ({ kind: "count" as const, n })),
      fc.integer({ min: 1, max: 60 }).map((n) => ({ kind: "minutes" as const, n })),
      fc.constant({ kind: "all" as const }),
    ),
    repeatEach: fc.integer({ min: 1, max: 5 }),
    repeatUntilAccuracy: fc.oneof(fc.constant(null), fc.integer({ min: 50, max: 100 }).map((p) => p / 100)),
    fade: fc.constantFrom("auto" as const, 0 as const, 1 as const, 2 as const, 3 as const),
    mistakeMode: fc.constantFrom("current" as const, "strict" as const, "free" as const),
    editorPreset: fc.constantFrom("current", "leetcode", "plain", "my-preset"),
    appearancePreset: fc.constantFrom("current", "monkeytype", "vscode"),
    prefill: fc.boolean(),
    notes: fc.constantFrom("after" as const, "before" as const, "off" as const),
    promptPanel: fc.boolean(),
  }),
});

/** Empty lastPractised and default-only values aren't encoded; normalise for comparison. */
function normalise(s: PracticeSetup): PracticeSetup {
  const f = { ...s.filters };
  if (f.lastPractised && Object.keys(f.lastPractised).length === 0) delete f.lastPractised;
  const seeded = s.sort === "random" || s.sort === "weighted-random";
  return { ...s, filters: f, seed: seeded ? s.seed : 1 };
}

describe("setup <-> URL", () => {
  it("round-trips any setup", () => {
    fc.assert(
      fc.property(setup, (s) => {
        const url = encodeSetup(s).toString();
        expect(decodeSetup(new URLSearchParams(url))).toEqual(normalise(s));
      }),
      { numRuns: 300 },
    );
  });

  it("the default setup is an empty query", () => {
    expect(encodeSetup(DEFAULT_SETUP).toString()).toBe("");
    expect(decodeSetup(new URLSearchParams())).toEqual(DEFAULT_SETUP);
  });

  it("is readable", () => {
    const q = encodeSetup({
      ...DEFAULT_SETUP,
      filters: {
        kinds: { values: { algorithm: "include", problem: "exclude" }, mode: "any" },
        topics: { values: { graph: "include", heap: "include" }, mode: "all" },
        typedLines: { min: 2, max: 10 },
        text: "heapq",
      },
      sort: "weakest",
      session: { ...DEFAULT_SETUP.session, size: { kind: "minutes", n: 20 }, repeatUntilAccuracy: 0.95 },
    });
    expect(decodeURIComponent(q.toString())).toBe(
      "kind=algorithm,-problem&topic=graph,heap&topic.all=1&lines=2-10&q=heapq&sort=weakest&size=20m&until=95",
    );
  });

  it("tolerates junk and keeps unrelated keys", () => {
    const s = decodeSetup(new URLSearchParams("lines=abc&sort=nope&size=-3&fade=9&until=500&kind=,,"));
    expect(s).toEqual(DEFAULT_SETUP);
    const merged = withSetup(new URLSearchParams("snippet=a&kind=idiom&ln=1"), {
      ...DEFAULT_SETUP,
      sort: "shortest",
    });
    expect(merged.toString()).toBe("snippet=a&ln=1&sort=shortest");
  });

  it("a single number is an exact range", () => {
    expect(decodeSetup(new URLSearchParams("lines=5")).filters.typedLines).toEqual({ min: 5, max: 5 });
  });
});
