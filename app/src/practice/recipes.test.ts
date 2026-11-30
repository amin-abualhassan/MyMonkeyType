import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { contextFor, type FilterEnv } from "../content/filters.ts";
import { buildIndex } from "../content/indexer.ts";
import { decodeSetup } from "../content/setup-url.ts";
import type { AttemptRecord } from "../data/schema.ts";
import type { QuestionAttempt } from "../data/question-schema.ts";
import {
  averageAttemptMs,
  BUILTIN_RECIPES,
  CONCEPT_REVIEW_RECIPE,
  beginStep,
  endStep,
  estimateMs,
  pickOne,
  recipeRunSchema,
  recipeSummary,
  resolveStep,
  startRecipe,
  stepFromLastSetup,
  stepLabel,
  stepSetup,
  withStepSetup,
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
/** a step of Daily by its mode (S7 put a questions step after the due reviews) */
const dailyStep = (mode: RecipeStep["mode"]) =>
  daily.steps.find((s) => s.mode === mode)!;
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
      "questions",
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
      { ...dailyStep("due-reviews"), size: { kind: "count", n: 3 } },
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
    expect(resolveStep(dailyStep("due-reviews"), ctx()).empty).toBe(true);
  });

  it("new cards: never-practised units in curriculum order, up to what is left today", () => {
    const practised = new Map<string, DerivedCard>([
      [snippets[0]!.id, { state: "learning" } as DerivedCard],
    ]);
    const r = resolveStep(
      dailyStep("new-cards"),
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
      dailyStep("new-cards"),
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

  it("snippets you hid never come back as new cards or due reviews", () => {
    const byOrder = [...snippets].sort((x, y) => x.order - y.order);
    const hidden = byOrder.slice(0, 3).map((x) => x.id);
    const hiddenEnv: FilterEnv = {
      now: NOW,
      context: contextFor(snippets, new Map(), {
        stars: [],
        flags: [],
        hidden,
      }),
    };
    const fresh = resolveStep(
      dailyStep("new-cards"),
      ctx({ env: hiddenEnv }),
    ).queue;
    expect(fresh.some((id) => hidden.includes(id))).toBe(false);
    expect(fresh[0]).toBe(byOrder[3]!.id);
    const due = resolveStep(
      dailyStep("due-reviews"),
      ctx({
        env: hiddenEnv,
        today: {
          due: [hidden[0]!, byOrder[5]!.id],
          learning: [],
          newLeft: 0,
          reviewsLeft: 60,
          nextDue: null,
        },
      }),
    ).queue;
    expect(due).toEqual([byOrder[5]!.id]);
  });

  it("worst lines of the weakest reviewed card today; empty (skipped) when none was reviewed", () => {
    expect(resolveStep(dailyStep("chunk-worst"), ctx()).empty).toBe(true);
    expect(dailyStep("chunk-worst").skipIfEmpty).toBe(true);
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
      dailyStep("chunk-worst"),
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
    // one hard problem, the attempt capped at 25 minutes (not a 25-minute
    // session, which ended after one attempt anyway: review finding)
    expect(p.get("cap")).toBe("25m");
    expect(decodeSetup(p).session.attemptCap).toBe(25 * 60);
    expect(stepLabel(interview.steps[0]!)).toBe(
      "solve from blank · 1 item · 25 min cap",
    );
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

  it("a timed whole-snippet step runs its filters for its time (not one pinned snippet)", () => {
    const timed: RecipeStep = {
      mode: "normal",
      source: "q:kind=idiom",
      size: { kind: "seconds", n: 600 },
      fade: { style: "lines", level: 0 },
      options: "",
      skipIfEmpty: true,
    };
    const r = resolveStep(timed, ctx());
    const p = q(r.query);
    expect(p.get("size")).toBe("10m");
    expect(p.get("ids")).toBeNull();
    expect(p.get("kind")).toBe("idiom");
    expect(r.queue.length).toBeGreaterThan(1);
    expect(r.empty).toBe(false);
  });

  it("Daily's due reviews and new cards go up to today's limit", () => {
    expect(stepLabel(dailyStep("due-reviews"))).toBe(
      "due reviews · up to today's limit",
    );
    expect(stepLabel(dailyStep("new-cards"))).toBe(
      "new cards · up to today's limit",
    );
    const due = snippets.slice(0, 90).map((s) => s.id);
    const r = resolveStep(
      dailyStep("due-reviews"),
      ctx({
        today: {
          due,
          learning: [],
          newLeft: 30,
          reviewsLeft: 90,
          nextDue: null,
        },
      }),
    );
    expect(r.queue).toHaveLength(90);
    const n = resolveStep(
      dailyStep("new-cards"),
      ctx({
        // you raised new cards per day to 30
        sr: { ...DEFAULT_SR, newPerDay: 30 },
        today: {
          due: [],
          learning: [],
          newLeft: 30,
          reviewsLeft: 90,
          nextDue: null,
        },
      }),
    );
    expect(n.queue).toHaveLength(30);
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

  it("the time per attempt comes from whole snippets in ordinary sessions only", () => {
    const rec = (mode: "normal" | "sprint", activeMs: number) =>
      ({
        completed: true,
        mode,
        activeMs,
        fadeLevel: 0,
      }) as unknown as AttemptRecord;
    expect(averageAttemptMs([])).toBe(45_000);
    expect(
      averageAttemptMs([
        rec("normal", 60_000),
        rec("sprint", 1_000),
        rec("sprint", 1_000),
        rec("normal", 40_000),
      ]),
    ).toBe(50_000);
    // drills (a line or two) leave the average for whole snippets alone
    const drill = { ...rec("normal", 4_000), snippetId: "drill.x.y" };
    const units = [
      { id: "drill.x.y", kind: "drill" as const },
      { id: "a", kind: "pattern" as const },
    ];
    expect(
      averageAttemptMs(
        [rec("normal", 60_000), drill, drill, rec("normal", 40_000)],
        units,
      ),
    ).toBe(50_000);
  });

  it("the step editor: a step as a setup and back, nothing lost", () => {
    for (const r of BUILTIN_RECIPES)
      for (const st of r.data.steps) {
        const back = withStepSetup(st, stepSetup(st));
        expect(back.mode).toBe(st.mode);
        expect(back.size).toEqual(st.size);
        expect(back.fade).toEqual(st.fade);
        // the same practice setup, whichever way it was split
        expect(decodeSetup(q(resolveStep(back, ctx()).query))).toEqual(
          decodeSetup(q(resolveStep(st, ctx()).query)),
        );
      }
    const interview = BUILTIN_RECIPES.find((r) => r.id === "interview")!.data
      .steps[0]!;
    const s0 = stepSetup(interview);
    expect(s0.filters.kinds?.values).toEqual({ problem: "include" });
    expect(s0.session.mistakeMode).toBe("strict");
    expect(s0.session.attemptCap).toBe(25 * 60);
  });

  it("the step editor: filters go to the source, session settings to the options", () => {
    const st: RecipeStep = {
      mode: "cloze",
      source: "q:kind=idiom&mode=strict",
      size: { kind: "count", n: 3 },
      fade: { style: "lines", level: 0 },
      options: "",
      skipIfEmpty: true,
    };
    const setup = stepSetup(st);
    // the cloze options show for a cloze step
    expect(setup.session.practiceMode).toBe("cloze");
    const edited = withStepSetup(st, {
      ...setup,
      filters: {
        ...setup.filters,
        topics: { values: { graph: "include" }, mode: "any" },
      },
      session: {
        ...setup.session,
        mistakeMode: "free",
        cloze: { strategies: ["api"], density: "high", showLength: false },
      },
    });
    const src = q(edited.source.slice(2));
    const opt = q(edited.options);
    expect(src.get("kind")).toBe("idiom");
    expect(src.get("topic")).toBe("graph");
    expect(src.has("mode")).toBe(false);
    expect(opt.get("mode")).toBe("free");
    expect(opt.get("density")).toBe("high");
    // the step's own mode, size and fade never end up in its options
    expect(opt.has("pmode")).toBe(false);
    expect(opt.has("size")).toBe(false);
    expect(opt.has("fade")).toBe(false);
    // an auto source stays auto; only its options change
    const auto = withStepSetup({ ...st, source: "auto" }, setup);
    expect(auto.source).toBe("auto");
    // use last setup
    const last = stepFromLastSetup(
      { ...st, source: "auto" },
      "kind=problem&diff=hard&mode=free&size=5&fade=2",
    );
    expect(q(last.source.slice(2)).get("kind")).toBe("problem");
    expect(q(last.source.slice(2)).get("diff")).toBe("hard");
    expect(q(last.options).get("mode")).toBe("free");
    expect(q(last.options).has("size")).toBe(false);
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

describe("recipeSummary (question track)", () => {
  it("counts questions right first time and solutions that passed, not typing speed", () => {
    const run = {
      ...startRecipe(
        CONCEPT_REVIEW_RECIPE,
        "run-1",
        Date.parse("2026-11-30T09:00:00Z"),
        null,
      ),
      phase: "done" as const,
      results: [
        { skipped: true, attemptIds: [] },
        { skipped: false, attemptIds: ["q1", "q2", "q3", "t1"] },
        { skipped: false, attemptIds: ["s1"] },
      ],
    };
    const q = (id: string, ok: boolean, kind: "answer" | "typed" = "answer") =>
      ({ id, ok, kind, submitMs: 4000 }) as unknown as QuestionAttempt;
    const solve = {
      id: "s1",
      activeMs: 60_000,
      solve: { ok: true },
    } as unknown as AttemptRecord;
    const sum = recipeSummary(
      run,
      [solve],
      [q("q1", true), q("q2", false), q("q3", true), q("t1", true, "typed")],
    );
    expect(sum.steps[0]!.skipped).toBe(true);
    expect(sum.steps[1]).toMatchObject({
      kind: "questions",
      attempts: 3,
      right: 2,
      activeMs: 12_000,
    });
    expect(sum.steps[2]).toMatchObject({
      kind: "solve",
      attempts: 1,
      right: 1,
      activeMs: 60_000,
    });
    expect(sum.attempts).toBe(4);
    expect(sum.activeMs).toBe(72_000);
  });
});
