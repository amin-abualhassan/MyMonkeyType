import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { contextFor, type FilterEnv } from "../content/filters.ts";
import { buildIndex } from "../content/indexer.ts";
import { decodeSetup } from "../content/setup-url.ts";
import {
  BUILTIN_RECIPES,
  beginStep,
  endStep,
  estimateMs,
  pickOne,
  recipeRunSchema,
  resolveStep,
  startRecipe,
  type RecipeStep,
  type StepContext,
} from "./recipes.ts";
import { DEFAULT_SR, type DerivedCard, type Today } from "./srs.ts";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const { snippets } = buildIndex(path.join(repoRoot, "content"));
const env: FilterEnv = {
  now: Date.now(),
  context: contextFor(snippets, new Map(), {
    stars: [],
    flags: [],
    hidden: [],
  }),
};
const NOW = Date.now();

function ctx(over: Partial<StepContext> = {}): StepContext {
  const today: Today = {
    due: [],
    learning: [],
    newLeft: 8,
    reviewsLeft: 60,
    nextDue: null,
  };
  return {
    snippets,
    env,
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
const daily = BUILTIN_RECIPES.find((r) => r.id === "daily")!.data;
const q = (s: string) => new URLSearchParams(s);

describe("recipes (P2-6)", () => {
  it("the four built-ins are valid recipes", () => {
    expect(BUILTIN_RECIPES.map((r) => r.id)).toEqual([
      "daily",
      "warm-up",
      "deep-dive",
      "interview",
    ]);
    expect(daily.steps.map((s) => s.mode)).toEqual([
      "sprint",
      "due-reviews",
      "new-cards",
      "symbol-drill",
      "chunk-worst",
    ]);
  });

  it("a sprint step: stream size and the source's filters", () => {
    const r = resolveStep(daily.steps[0]!, ctx());
    expect(q(r.query).get("pmode")).toBe("sprint");
    expect(q(r.query).get("stream")).toBe("60s");
    expect(r.setup.filters.kinds?.values).toEqual({ idiom: "include" });
    expect(r.empty).toBe(false);
    for (const id of r.queue)
      expect(snippets.find((s) => s.id === id)!.kind).toBe("idiom");
  });

  it("due reviews: today's due cards, up to the step size; empty without any", () => {
    const due = snippets.slice(0, 5).map((s) => s.id);
    const r = resolveStep(
      { ...daily.steps[1]!, size: { kind: "count", n: 3 } },
      ctx({
        today: {
          due,
          learning: [],
          newLeft: 0,
          reviewsLeft: 60,
          nextDue: null,
        },
      }),
    );
    expect(r.queue).toEqual(due.slice(0, 3));
    expect(q(r.query).get("ids")).toBe(due.slice(0, 3).join(","));
    expect(q(r.query).get("fade")).toBe("auto");
    expect(resolveStep(daily.steps[1]!, ctx()).empty).toBe(true);
  });

  it("new cards: never-practised units in curriculum order, up to what is left today", () => {
    const practised = new Map<string, DerivedCard>([
      [snippets[0]!.id, { state: "learning" } as DerivedCard],
    ]);
    const r = resolveStep(
      daily.steps[2]!,
      ctx({
        cards: practised,
        today: {
          due: [],
          learning: [],
          newLeft: 2,
          reviewsLeft: 60,
          nextDue: null,
        },
      }),
    );
    expect(r.queue).toEqual(snippets.slice(1, 3).map((s) => s.id));
    const none = resolveStep(
      daily.steps[2]!,
      ctx({
        today: {
          due: [],
          learning: [],
          newLeft: 0,
          reviewsLeft: 60,
          nextDue: null,
        },
      }),
    );
    expect(none.empty).toBe(true);
  });

  it("worst lines of the weakest reviewed card today; empty (skipped) when none was reviewed", () => {
    expect(resolveStep(daily.steps[4]!, ctx()).empty).toBe(true);
    expect(daily.steps[4]!.skipIfEmpty).toBe(true);
    const id = snippets[3]!.id;
    const card = {
      id,
      log: [
        {
          at: new Date(NOW).toISOString(),
          attemptId: "x",
          rating: 3,
          scheduledDays: 1,
        },
      ],
    } as unknown as DerivedCard;
    const r = resolveStep(
      daily.steps[4]!,
      ctx({
        cards: new Map([[id, card]]),
        history: [
          {
            id: "x",
            snippetId: id,
            finishedAt: new Date(NOW).toISOString(),
            accuracy: 0.9,
          } as never,
        ],
      }),
    );
    expect(r.queue).toEqual([id]);
    expect(q(r.query).get("pmode")).toBe("chunk");
    expect(q(r.query).get("clean")).toBe("3");
  });

  it("options and fade end up in the step's query", () => {
    const interview = BUILTIN_RECIPES.find((r) => r.id === "interview")!.data;
    const r = resolveStep(interview.steps[0]!, ctx());
    const p = q(r.query);
    expect(p.get("mode")).toBe("strict");
    expect(p.get("preset")).toBe("leetcode");
    expect(p.get("fade")).toBe("3");
    expect(p.get("size")).toBe("25m");
    expect(r.queue).toHaveLength(1);
    expect(snippets.find((s) => s.id === r.queue[0])!.difficulty).toBe("hard");
    const styled: RecipeStep = {
      ...interview.steps[0]!,
      fade: { style: "identifiers", level: 0 },
    };
    expect(q(resolveStep(styled, ctx()).query).get("fstyle")).toBe(
      "identifiers",
    );
  });

  it("a preset source uses the preset's filters", () => {
    const preset = decodeSetup(q("kind=gotcha"));
    const r = resolveStep(
      {
        ...daily.steps[0]!,
        mode: "normal",
        source: "preset:my-g",
        size: { kind: "count", n: 2 },
      },
      ctx({ preset: (id) => (id === "my-g" ? preset : undefined) }),
    );
    expect(r.queue).toHaveLength(2);
    for (const id of r.queue)
      expect(snippets.find((s) => s.id === id)!.kind).toBe("gotcha");
  });

  it("deep dive: one problem chosen at the start, every step on it", () => {
    const dd = BUILTIN_RECIPES.find((r) => r.id === "deep-dive")!.data;
    const one = pickOne(dd, ctx());
    expect(one).not.toBe(null);
    expect(snippets.find((s) => s.id === one)!.kind).toBe("problem");
    for (const st of dd.steps) {
      const r = resolveStep(st, ctx({ pinned: one }));
      expect(r.queue).toEqual([one]);
    }
    expect(
      q(resolveStep(dd.steps[2]!, ctx({ pinned: one })).query).get("fade"),
    ).toBe("2");
  });

  it("the run: interstitial, running, next step, done; it survives a round trip through JSON", () => {
    let run = startRecipe(BUILTIN_RECIPES[1]!, "run-1", NOW, null);
    expect(run.phase).toBe("next");
    run = beginStep(run, "pmode=sprint&stream=30s", "r1");
    expect(run.phase).toBe("running");
    run = endStep(run, { skipped: false, attemptIds: ["a", "b"] }, NOW);
    expect(run.index).toBe(1);
    expect(run.phase).toBe("next");
    run = endStep(run, { skipped: true, attemptIds: [] }, NOW);
    run = endStep(run, { skipped: false, attemptIds: ["c"] }, NOW);
    expect(run.phase).toBe("done");
    expect(run.finishedAt).not.toBe(null);
    expect(recipeRunSchema.parse(JSON.parse(JSON.stringify(run)))).toEqual(run);
  });

  it("estimates the total time", () => {
    const ms = estimateMs(
      daily,
      ctx({
        today: {
          due: ["a", "b"],
          learning: [],
          newLeft: 1,
          reviewsLeft: 60,
          nextDue: null,
        },
      }),
      40_000,
    );
    // 60 s sprint + 2 reviews + 1 new + 60 s drill + a chunk
    expect(ms).toBe(60_000 + 2 * 40_000 + 40_000 + 60_000 + 3 * 40_000 * 0.4);
  });
});
