/**
 * Phase 2.5 (D4.1): the Syntax drills recipe's steps, drill filters,
 * cloze leaving drills out, and the "my misses" file. Uses a small index
 * of made-up units so the answers are worked out by hand.
 */
import { describe, expect, it } from "vitest";
import {
  contextFor,
  DEFAULT_SETUP,
  selectSnippets,
  type FilterEnv,
} from "../content/filters.ts";
import { decodeSetup } from "../content/setup-url.ts";
import type { IndexedSnippet } from "../content/types.ts";
import type { AttemptRecord } from "../data/schema.ts";
import {
  appendMiss,
  formatMiss,
  MISSES_HEADER,
  newMiss,
  parseMisses,
  removeMiss,
} from "../data/misses.ts";
import { mixedReviewQuery } from "../ui/practice/drill-actions.ts";
import { drillSets, itemProgress } from "./drills.ts";
import {
  dueDrills,
  drillsToRedo,
  easyRecall,
  newCards,
  newDrills,
  resolveStep,
  SYNTAX_DRILLS_RECIPE,
  type StepContext,
} from "./recipes.ts";
import { DEFAULT_SR, type DerivedCard, type Today } from "./srs.ts";

const DAY = 86_400_000;
const NOW = new Date(2026, 10, 20, 12, 0, 0).getTime();

let order = 0;
function unit(id: string, over: Partial<IndexedSnippet> = {}): IndexedSnippet {
  const fileId = over.fileId ?? id;
  return {
    id,
    fileId,
    itemId: null,
    title: id,
    kind: "problem",
    topics: ["array"],
    patterns: [],
    structures: [],
    difficulty: "easy",
    sources: [],
    tags: [],
    leetcode: null,
    complexity: null,
    prompt: "p",
    notes: null,
    variantOf: null,
    related: [],
    category: "problems",
    path: "problems",
    file: `problems/${id}.py`,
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
const drill = (set: string, item: string, over: Partial<IndexedSnippet> = {}) =>
  unit(`drill.${set}.${item}`, {
    fileId: `drill.${set}`,
    itemId: item,
    kind: "drill",
    category: "drills",
    path: "drills",
    drillType: "write",
    recall: true,
    ...over,
  });

const S1 = ["a", "b", "c"].map((i) => drill("s1", i));
const S2 = [
  drill("s2", "a", { drillType: "predict" }),
  drill("s2", "b", { drillType: "fix" }),
];
const PROBLEMS = [
  unit("lc.easy-one"),
  unit("lc.easy-two"),
  unit("lc.medium-one", { difficulty: "medium" }),
  unit("lc.easy-one.resolve-x", {
    drillType: "resolve",
    recall: true,
    variantOf: "lc.easy-one",
  }),
];
const ALL = [...S1, ...S2, ...PROBLEMS];

let seq = 0;
function attempt(
  id: string,
  t: number,
  o: Partial<AttemptRecord> = {},
): AttemptRecord {
  seq++;
  return {
    v: 1,
    id: `r${seq}`,
    snippetId: id,
    contentHash: "h",
    sessionId: null,
    startedAt: new Date(t - 5000).toISOString(),
    finishedAt: new Date(t).toISOString(),
    completed: true,
    submittedWithMistakes: false,
    mistakesLeft: 0,
    fadeLevel: 3,
    fadeSeed: 1,
    mistakeMode: "strict",
    editorPresetId: "leetcode",
    usedPrefill: true,
    activeMs: 5000,
    effectiveChars: 10,
    cpm: 120,
    wpm: 24,
    keystrokes: 10,
    contentKeystrokes: 10,
    correctKeystrokes: 10,
    accuracy: 1,
    backspaces: 0,
    pasteAttempts: 0,
    errors: [],
    hesitations: [],
    hints: [],
    timePerLine: [],
    firstKeyMs: 1000,
    ...o,
  };
}

const env = (solid: Set<string> = new Set()): FilterEnv => ({
  now: NOW,
  context: contextFor(
    ALL,
    new Map(),
    { stars: [], flags: [], hidden: [] },
    { solid },
  ),
});

function ctx(over: Partial<StepContext> = {}): StepContext {
  const today: Today = {
    due: [],
    learning: [],
    newLeft: 8,
    newDrillsLeft: 8,
    reviewsLeft: 60,
    nextDue: null,
  };
  return {
    snippets: ALL,
    env: env(),
    cards: new Map(),
    today,
    sr: DEFAULT_SR,
    history: [],
    preset: () => undefined,
    now: NOW,
    pinned: null,
    seed: 1,
    ...over,
  };
}
const card = (state: DerivedCard["state"], due: number | null = null) =>
  ({ state, due }) as DerivedCard;

describe("the Syntax drills recipe (D4.1)", () => {
  it("four steps, each skipped when empty", () => {
    expect(SYNTAX_DRILLS_RECIPE.name).toBe("Syntax drills (15 min)");
    expect(
      SYNTAX_DRILLS_RECIPE.data.steps.map((s) => [s.mode, s.size]),
    ).toEqual([
      ["drill-redo", { kind: "count", n: 10 }],
      ["drill-due", { kind: "count", n: 25 }],
      ["drill-new", { kind: "count", n: 8 }],
      ["recall-easy", { kind: "count", n: 2 }],
    ]);
    expect(SYNTAX_DRILLS_RECIPE.data.steps.every((s) => s.skipIfEmpty)).toBe(
      true,
    );
  });

  it("1. drills to redo: latest recall in the last 7 days rated Again", () => {
    const history = [
      attempt(S1[0]!.id, NOW - DAY, { accuracy: 0.5 }),
      attempt(S1[1]!.id, NOW - DAY, { revealed: true }),
      attempt(S1[1]!.id, NOW - 3_600_000),
      attempt(S2[0]!.id, NOW - 9 * DAY, { accuracy: 0.5 }),
    ];
    expect(drillsToRedo(ctx({ history }), 10)).toEqual([S1[0]!.id]);
    const r = resolveStep(
      SYNTAX_DRILLS_RECIPE.data.steps[0]!,
      ctx({ history }),
    );
    expect(r.queue).toEqual([S1[0]!.id]);
    expect(new URLSearchParams(r.query).get("ids")).toBe(S1[0]!.id);
    expect(resolveStep(SYNTAX_DRILLS_RECIPE.data.steps[0]!, ctx()).empty).toBe(
      true,
    );
  });

  it("2. due drills: today's due list, drills only", () => {
    const today: Today = {
      due: ["lc.easy-one", S2[1]!.id, S1[2]!.id],
      learning: [],
      newLeft: 8,
      newDrillsLeft: 8,
      reviewsLeft: 60,
      nextDue: null,
    };
    expect(dueDrills(ctx({ today }), 25)).toEqual([S2[1]!.id, S1[2]!.id]);
  });

  it("3. new drills: the first unfinished set, learning items first, new ones up to the budget", () => {
    const cards = new Map([[S1[0]!.id, card("learning")]]);
    expect(newDrills(ctx({ cards }), 8)).toEqual(S1.map((u) => u.id));
    const budget1 = ctx({
      cards,
      today: { ...ctx().today, newDrillsLeft: 1 },
    });
    expect(newDrills(budget1, 8)).toEqual([S1[0]!.id, S1[1]!.id]);
    // set 1 solid: set 2 comes next
    const solid = S1.flatMap((u) => [
      attempt(u.id, NOW - 2 * DAY),
      attempt(u.id, NOW - DAY),
    ]);
    expect(newDrills(ctx({ history: solid }), 8)).toEqual(S2.map((u) => u.id));
    // set 1 all in review but not solid yet: set 2's new drills
    const reviewing = new Map(S1.map((u) => [u.id, card("review", NOW + DAY)]));
    expect(newDrills(ctx({ cards: reviewing }), 8)).toEqual(
      S2.map((u) => u.id),
    );
  });

  it("Daily's new cards leave drills out (they have their own budget)", () => {
    expect(newCards(ctx(), 10)).toEqual([
      "lc.easy-one",
      "lc.easy-two",
      "lc.medium-one",
      "lc.easy-one.resolve-x",
    ]);
  });

  it("4. easy problems from memory: due first, then least recently practised, at fade 3", () => {
    const history = [attempt("lc.easy-one", NOW - DAY)];
    const cards = new Map([["lc.easy-two", card("review", NOW - 3_600_000)]]);
    expect(easyRecall(ctx({ history, cards }), 2)).toEqual([
      "lc.easy-two",
      "lc.easy-one.resolve-x",
    ]);
    const r = resolveStep(
      SYNTAX_DRILLS_RECIPE.data.steps[3]!,
      ctx({ history, cards }),
    );
    expect(new URLSearchParams(r.query).get("fade")).toBe("3");
    expect(r.queue).toHaveLength(2);
  });
});

describe("drill filters (D4.3)", () => {
  it("drill type, drill set and solid", () => {
    const pick = (q: string, solid?: Set<string>) =>
      selectSnippets(
        ALL,
        {
          ...decodeSetup(new URLSearchParams(q)),
          session: { ...DEFAULT_SETUP.session, size: { kind: "all" } },
        },
        env(solid),
      ).queue;
    expect(pick("dtype=predict,fix")).toEqual([S2[0]!.id, S2[1]!.id]);
    expect(pick("dtype=resolve")).toEqual(["lc.easy-one.resolve-x"]);
    expect(pick("dset=drill.s2")).toEqual(S2.map((u) => u.id));
    expect(pick("dset=-drill.s1&kind=drill")).toEqual(S2.map((u) => u.id));
    expect(pick("kind=drill&solid=yes", new Set([S1[1]!.id]))).toEqual([
      S1[1]!.id,
    ]);
    expect(pick("kind=drill&solid=no", new Set([S1[1]!.id]))).toHaveLength(4);
  });

  it("fill in the blanks leaves drills out unless asked for", () => {
    const cloze = (q: string) =>
      selectSnippets(
        ALL,
        decodeSetup(new URLSearchParams(`${q}&pmode=cloze&size=all`)),
        env(),
      ).queue;
    expect(cloze("").some((id) => id.startsWith("drill."))).toBe(false);
    expect(cloze("kind=drill")).toHaveLength(5);
    expect(cloze(`ids=${S1[0]!.id}`)).toEqual([S1[0]!.id]);
  });
});

describe("mixed drill review", () => {
  it("due drills and solid items of finished sets, shuffled; null when none", () => {
    const sets = drillSets(ALL);
    const solid = S1.flatMap((u) => [
      attempt(u.id, NOW - 2 * DAY),
      attempt(u.id, NOW - DAY),
    ]);
    const items = itemProgress(
      solid,
      sets.flatMap((s) => s.items),
    );
    const due = (id: string) =>
      id === S2[0]!.id ? card("review", NOW - 1000) : null;
    const q = mixedReviewQuery(sets, items, due, NOW, 7)!;
    const ids = new URLSearchParams(q).get("ids")!.split(",");
    expect([...ids].sort()).toEqual([...S1.map((u) => u.id), S2[0]!.id].sort());
    expect(
      mixedReviewQuery(sets, itemProgress([], []), () => null, NOW, 7),
    ).toBeNull();
  });
});

describe("my misses (content/_inbox/misses.md)", () => {
  it("appends, parses, marks processed entries and deletes", () => {
    const a = newMiss("deque\npopleft", "lc.two-sum", NOW);
    expect(a).toMatchObject({
      text: "deque popleft",
      context: "lc.two-sum",
      processed: false,
    });
    let file = appendMiss("", a);
    expect(file.startsWith(MISSES_HEADER)).toBe(true);
    const b = newMiss("dict.get default", "", NOW, parseMisses(file));
    expect(b.id).not.toBe(a.id);
    file = appendMiss(file, b);
    expect(parseMisses(file).map((e) => e.text)).toEqual([
      "deque popleft",
      "dict.get default",
    ]);
    // /process-misses ticks an entry and lists its drills
    file = file.replace(
      formatMiss(a),
      formatMiss({
        ...a,
        processed: true,
        drills: ["drill.my-misses.popleft", "drill.my-misses.deque"],
      }),
    );
    const [pa, pb] = parseMisses(file);
    expect(pa).toMatchObject({
      processed: true,
      drills: ["drill.my-misses.popleft", "drill.my-misses.deque"],
    });
    expect(pb!.context).toBe("");
    const after = removeMiss(file, a.id);
    expect(parseMisses(after).map((e) => e.id)).toEqual([b.id]);
    expect(after.startsWith(MISSES_HEADER)).toBe(true);
  });

  it("the header's own example lines are never entries", () => {
    expect(parseMisses(MISSES_HEADER)).toEqual([]);
  });
});
