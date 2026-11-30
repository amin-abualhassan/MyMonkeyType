/**
 * Session recipes (docs/PLAN_PHASE2.md P2-6): multi-step sessions. Pure.
 *
 * A step names a mode, a source, a size, a fade and options; it resolves to
 * an ordinary practice setup (the practice URL's query), so every step runs
 * on the same machinery as any session. A recipe run is a small state
 * machine kept in user.json so it can be resumed.
 */
import { z } from "zod";
import {
  DEFAULT_SESSION,
  selectSnippets,
  type FilterEnv,
  type PracticeSetup,
} from "../content/filters.ts";
import { decodeSetup, withSetup } from "../content/setup-url.ts";
import type { IndexedSnippet } from "../content/types.ts";
import type { AttemptRecord, PracticeMode } from "../data/schema.ts";
import type { QuestionAttempt } from "../data/question-schema.ts";
import { FADE_STYLES, type FadeStyle } from "../engine/fade-styles.ts";
import {
  localDay,
  type DerivedCard,
  type SrSettings,
  type Today,
} from "./srs.ts";
import { isWholeAttempt } from "./attempt-kinds.ts";
import type { QuestionSource, SessionItem } from "./question-session.ts";
import {
  drillSets,
  itemProgress,
  toRedo,
  type ItemProgress,
} from "./drills.ts";

export const RECIPE_MODES = [
  "normal",
  "sprint",
  "cloze",
  "symbol-drill",
  "chunk-worst",
  "due-reviews",
  "new-cards",
  // Phase 2.5 syntax drills (D4.1)
  "drill-redo",
  "drill-due",
  "drill-new",
  "recall-easy",
  // question track (S7)
  "questions",
  "solve",
] as const;
export type RecipeMode = (typeof RECIPE_MODES)[number];

export const RECIPE_MODE_LABELS: Record<RecipeMode, string> = {
  normal: "whole snippets",
  sprint: "sprint",
  cloze: "fill in the blanks",
  "symbol-drill": "symbol drill",
  "chunk-worst": "worst lines",
  "due-reviews": "due reviews",
  "new-cards": "new cards",
  "drill-redo": "drills to redo",
  "drill-due": "due drills",
  "drill-new": "new drills",
  "recall-easy": "easy problems from memory",
  questions: "questions",
  solve: "solve from blank",
};

/** a count, a time, or (due reviews / new cards) "up to today's limit" (n unused) */
export type StepSize =
  | { kind: "count"; n: number }
  | { kind: "seconds"; n: number }
  | { kind: "limit"; n: number };

export type RecipeStep = {
  mode: RecipeMode;
  /** "auto", "preset:<practice preset id>", or "q:<practice URL query>" (filters, sort) */
  source: string;
  size: StepSize;
  fade: { style: FadeStyle; level: "auto" | 0 | 1 | 2 | 3 };
  /** more practice URL keys: mistake mode, editor preset, cloze, clean, prompt panel… */
  options: string;
  skipIfEmpty: boolean;
};

export type RecipeData = {
  description?: string;
  steps: RecipeStep[];
  /** every step works on one problem chosen when the recipe starts (Deep dive) */
  pinOne?: boolean;
};

const stepSchema = z.object({
  mode: z.enum(RECIPE_MODES),
  source: z.string(),
  size: z.union([
    z.object({ kind: z.literal("count"), n: z.number().int().min(1) }),
    z.object({ kind: z.literal("seconds"), n: z.number().int().min(1) }),
    z.object({ kind: z.literal("limit"), n: z.number().int().min(0) }),
  ]),
  fade: z.object({
    style: z.enum(FADE_STYLES),
    level: z.union([
      z.literal("auto"),
      z.literal(0),
      z.literal(1),
      z.literal(2),
      z.literal(3),
    ]),
  }),
  options: z.string(),
  skipIfEmpty: z.boolean(),
});

export const recipeSchema = z.object({
  description: z.string().optional(),
  steps: z.array(stepSchema).min(1),
  pinOne: z.boolean().optional(),
});

const step = (
  mode: RecipeMode,
  over: Partial<RecipeStep> = {},
): RecipeStep => ({
  mode,
  source: "auto",
  size: { kind: "count", n: 10 },
  fade: { style: "lines", level: "auto" },
  options: "",
  skipIfEmpty: true,
  ...over,
});

/** The four built-in recipes (read-only; duplicate to change). */
export const BUILTIN_RECIPES: readonly {
  id: string;
  name: string;
  builtIn: true;
  data: RecipeData;
}[] = [
  {
    id: "daily",
    name: "Daily",
    builtIn: true,
    data: {
      description: "sprint, due reviews, new cards, symbol drill, worst lines",
      steps: [
        step("sprint", {
          source: "q:kind=idiom&lines=-6",
          size: { kind: "seconds", n: 60 },
          fade: { style: "lines", level: 0 },
        }),
        step("due-reviews", { size: { kind: "limit", n: 0 } }),
        // question track (S7): due concepts, up to 10
        step("questions", {
          source: "q:qstate=due",
          size: { kind: "count", n: 10 },
        }),
        step("new-cards", { size: { kind: "limit", n: 0 } }),
        step("symbol-drill", {
          size: { kind: "seconds", n: 60 },
          fade: { style: "lines", level: 0 },
        }),
        step("chunk-worst", {
          size: { kind: "count", n: 1 },
          options: "clean=3",
        }),
      ],
    },
  },
  {
    id: "warm-up",
    name: "Warm-up (10 min)",
    builtIn: true,
    data: {
      description: "30 s sprint, 3 blanks at medium density, 1 due review",
      steps: [
        step("sprint", {
          size: { kind: "seconds", n: 30 },
          fade: { style: "lines", level: 0 },
        }),
        step("cloze", {
          source: "q:sort=weighted-random",
          size: { kind: "count", n: 3 },
          options: "density=medium",
        }),
        step("due-reviews", { size: { kind: "count", n: 1 } }),
      ],
    },
  },
  {
    id: "deep-dive",
    name: "Deep dive",
    builtIn: true,
    data: {
      description:
        "one problem up the ladder: fade 0, 1, 2, 3, then its worst lines until clean",
      pinOne: true,
      steps: [
        step("normal", {
          source: "q:kind=problem&sort=weakest",
          size: { kind: "count", n: 1 },
          fade: { style: "lines", level: 0 },
          skipIfEmpty: false,
        }),
        step("normal", {
          size: { kind: "count", n: 1 },
          fade: { style: "lines", level: 1 },
        }),
        step("normal", {
          size: { kind: "count", n: 1 },
          fade: { style: "lines", level: 2 },
        }),
        step("normal", {
          size: { kind: "count", n: 1 },
          fade: { style: "lines", level: 3 },
        }),
        step("chunk-worst", {
          size: { kind: "count", n: 1 },
          options: "clean=3",
        }),
      ],
    },
  },
  {
    id: "interview",
    name: "Interview mode",
    builtIn: true,
    data: {
      description:
        "one hard problem solved from blank, LeetCode editor, 25 minutes from when it is shown, tests at the end",
      steps: [
        // S5: solve from blank; the 25 minutes count from when the problem
        // is shown, and the tests run once, at the end
        step("solve", {
          source: "q:kind=problem&diff=hard&sort=random",
          size: { kind: "count", n: 1 },
          fade: { style: "lines", level: 3 },
          options: "mode=strict&preset=leetcode&promptpanel=1&cap=25m",
          skipIfEmpty: false,
        }),
      ],
    },
  },
];

/**
 * Phase 2.5 (D4.1): "Syntax drills (15 min)". Read-only like the four
 * above, kept apart from them (their list is pinned by Phase 2's tests) and
 * listed with the file recipes through the content index.
 */
export const SYNTAX_DRILLS_RECIPE: {
  id: string;
  name: string;
  builtIn: true;
  data: RecipeData;
} = {
  id: "syntax-drills",
  name: "Syntax drills (15 min)",
  builtIn: true,
  data: {
    description:
      "drills you missed this week, due drills, new drills from your current set, then 1-2 easy problems from memory",
    steps: [
      step("drill-redo", { size: { kind: "count", n: 10 } }),
      step("drill-due", { size: { kind: "count", n: 25 } }),
      step("drill-new", { size: { kind: "count", n: 8 } }),
      step("recall-easy", {
        size: { kind: "count", n: 2 },
        fade: { style: "lines", level: 3 },
      }),
    ],
  },
};

/**
 * S7: retired recipe ids and what they became. "Syntax drills" (Phase 2.5)
 * is Concept review now: a default recipe pointing at it and a run of it
 * saved in user.json keep working.
 */
export const RECIPE_REDIRECTS: Readonly<Record<string, string>> = {
  "syntax-drills": "concept-review",
};

/**
 * Question track (S7): "Concept review (15 min)": due concepts, new ones
 * (the learning flow, up to the day's new-concept budget), then one easy
 * problem solved from blank. Every step skips if empty. Listed with the
 * file recipes like Syntax drills (the four built-ins are pinned).
 */
export const CONCEPT_REVIEW_RECIPE: {
  id: string;
  name: string;
  builtIn: true;
  data: RecipeData;
} = {
  id: "concept-review",
  name: "Concept review (15 min)",
  builtIn: true,
  data: {
    description:
      "due concepts, new concepts (notes, then a recognition and a production question), then 1 easy problem solved from blank",
    steps: [
      step("questions", {
        source: "q:qstate=due",
        size: { kind: "limit", n: 0 },
      }),
      step("questions", {
        source: "q:qstate=new,learning",
        size: { kind: "limit", n: 0 },
      }),
      step("solve", {
        source: "q:kind=problem&diff=easy&sort=weighted-random",
        size: { kind: "count", n: 1 },
        fade: { style: "lines", level: 3 },
      }),
    ],
  },
};

// ---- resolving a step ---------------------------------------------------------------

/** What a questions step needs to know (the question track's cards). */
export type QuestionStepContext = {
  /** the items a question session would ask (fixed plan, as the session would make it) */
  plan: (src: QuestionSource, size: number) => SessionItem[];
  /** due concepts and new concepts left today (estimates) */
  due: number;
  newLeft: number;
};

export type StepContext = {
  snippets: readonly IndexedSnippet[];
  env: FilterEnv;
  cards: ReadonlyMap<string, DerivedCard>;
  today: Today;
  sr: SrSettings;
  history: readonly AttemptRecord[];
  /** a practice preset's setup by id */
  preset: (id: string) => PracticeSetup | undefined;
  now: number;
  /** Deep dive: the one snippet every step works on */
  pinned: string | null;
  seed: number;
  /** question track: absent in contexts made before it (no question steps then) */
  questions?: QuestionStepContext;
};

export type ResolvedStep = {
  /** the practice URL query the step runs */
  query: string;
  setup: PracticeSetup;
  /** units it will practise (streams: a sample, for "is it empty") */
  queue: string[];
  empty: boolean;
};

function baseSetup(source: string, ctx: StepContext): PracticeSetup {
  if (source.startsWith("preset:"))
    return ctx.preset(source.slice(7)) ?? decodeSetup(new URLSearchParams());
  if (source.startsWith("q:"))
    return decodeSetup(new URLSearchParams(source.slice(2)));
  return decodeSetup(new URLSearchParams());
}

/** P2-6 "worst lines of the weakest reviewed card today": lowest accuracy among today's reviews. */
export function weakestReviewedToday(ctx: StepContext): string | null {
  const day = localDay(ctx.now);
  const reviewed = new Set<string>();
  const hidden = hiddenIds(ctx);
  for (const c of ctx.cards.values())
    if (
      !hidden.has(c.id) &&
      c.log.some((l) => l.rating !== null && localDay(Date.parse(l.at)) === day)
    )
      reviewed.add(c.id);
  let best: { id: string; acc: number } | null = null;
  for (const a of ctx.history) {
    if (
      !reviewed.has(a.snippetId) ||
      localDay(Date.parse(a.finishedAt)) !== day
    )
      continue;
    if (!best || a.accuracy < best.acc)
      best = { id: a.snippetId, acc: a.accuracy };
  }
  return best?.id ?? null;
}

/** Snippets you hid (Phase 1's "hide") never come back through a recipe. */
function hiddenIds(ctx: StepContext): Set<string> {
  return new Set(
    ctx.snippets.filter((s) => ctx.env.context(s).hidden).map((s) => s.id),
  );
}

/**
 * New cards to introduce (P2-5.4's new-card source), up to n. Drills have
 * their own budget and come through the Syntax drills recipe (D4.1).
 */
export function newCards(ctx: StepContext, n: number): string[] {
  const hidden = hiddenIds(ctx);
  const fresh = (s: IndexedSnippet) =>
    s.kind !== "drill" &&
    !hidden.has(s.id) &&
    (ctx.cards.get(s.id)?.state ?? "new") === "new";
  let pool: IndexedSnippet[];
  if (ctx.sr.newSource === "preset" && ctx.sr.newPresetId) {
    const setup = ctx.preset(ctx.sr.newPresetId);
    pool = setup
      ? selectSnippets(
          ctx.snippets,
          { ...setup, session: { ...setup.session, size: { kind: "all" } } },
          ctx.env,
        ).matching
      : [...ctx.snippets].sort((a, b) => a.order - b.order);
  } else if (ctx.sr.newSource === "weakest-topics") {
    // topics with the lowest accuracy so far first (topics never practised last)
    const acc = new Map<string, { sum: number; n: number }>();
    const topics = new Map(ctx.snippets.map((s) => [s.id, s.topics]));
    for (const a of ctx.history) {
      for (const t of topics.get(a.snippetId) ?? []) {
        const v = acc.get(t) ?? { sum: 0, n: 0 };
        acc.set(t, { sum: v.sum + a.accuracy, n: v.n + 1 });
      }
    }
    const score = (s: IndexedSnippet) =>
      Math.min(
        ...s.topics.map((t) =>
          acc.has(t) ? acc.get(t)!.sum / acc.get(t)!.n : 2,
        ),
        2,
      );
    pool = [...ctx.snippets].sort(
      (a, b) => score(a) - score(b) || a.order - b.order,
    );
  } else {
    pool = [...ctx.snippets].sort((a, b) => a.order - b.order);
  }
  return pool
    .filter(fresh)
    .slice(0, n)
    .map((s) => s.id);
}

// ---- Phase 2.5 drill steps (D4.1) ------------------------------------------------

function drillContext(ctx: StepContext) {
  const hidden = hiddenIds(ctx);
  const units = ctx.snippets.filter(
    (s) => s.kind === "drill" && !hidden.has(s.id),
  );
  const sets = drillSets(units);
  const ids = sets.flatMap((s) => s.items);
  const items = itemProgress(ctx.history, ids, ctx.sr.drillThresholds);
  return { sets, ids, items };
}

/** Drills whose latest recall in the last 7 days was rated Again (the sheet's ✗), up to n. */
export function drillsToRedo(ctx: StepContext, n: number): string[] {
  const { ids } = drillContext(ctx);
  return toRedo(ctx.history, ids, ctx.now, ctx.sr.drillThresholds).slice(0, n);
}

/** Due drill reviews, in Today's order (due first, least retrievable first), up to n. */
export function dueDrills(ctx: StepContext, n: number): string[] {
  const drills = new Set(drillContext(ctx).ids);
  return ctx.today.due.filter((id) => drills.has(id)).slice(0, n);
}

/**
 * New drills from the first unfinished set in curriculum order: the set's
 * started-but-not-yet-recalled items first (they take no budget), then new
 * ones up to today's new-drill budget. A set with neither (everything in
 * review, waiting to become solid) passes to the next unfinished one.
 */
export function newDrills(ctx: StepContext, n: number): string[] {
  const { sets, items } = drillContext(ctx);
  const budget = ctx.today.newDrillsLeft ?? ctx.sr.newDrillsPerDay;
  const state = (id: string) => ctx.cards.get(id)?.state ?? "new";
  const solid = (id: string) =>
    (items.get(id) as ItemProgress | undefined)?.solid ?? false;
  for (const set of sets) {
    if (set.items.every(solid)) continue;
    const learning = set.items.filter((id) => state(id) === "learning");
    const fresh = set.items
      .filter((id) => state(id) === "new")
      .slice(0, Math.max(0, budget));
    const pick = [...learning, ...fresh].slice(0, n);
    if (pick.length > 0) return pick;
  }
  return [];
}

/** D4.1 step 4: easy problems (re-solve variants included) from memory, due first, then least recently practised. */
export function easyRecall(ctx: StepContext, n: number): string[] {
  const hidden = hiddenIds(ctx);
  const last = new Map<string, number>();
  for (const a of ctx.history) {
    const t = Date.parse(a.finishedAt);
    if (t > (last.get(a.snippetId) ?? -Infinity)) last.set(a.snippetId, t);
  }
  const pool = ctx.snippets.filter(
    (s) =>
      s.kind === "problem" &&
      s.difficulty === "easy" &&
      !hidden.has(s.id) &&
      ctx.cards.get(s.id)?.state !== "suspended",
  );
  const due = (s: IndexedSnippet) => {
    const c = ctx.cards.get(s.id);
    return c && c.state === "review" && c.due !== null && c.due <= ctx.now
      ? c.due
      : Infinity;
  };
  return pool
    .sort(
      (a, b) =>
        due(a) - due(b) ||
        (last.get(a.id) ?? -Infinity) - (last.get(b.id) ?? -Infinity) ||
        a.order - b.order,
    )
    .slice(0, n)
    .map((s) => s.id);
}

const sizeQuery = (size: StepSize) =>
  size.kind !== "seconds"
    ? String(Math.max(1, size.n))
    : `${Math.max(1, Math.round(size.n / 60))}m`;

export function resolveStep(st: RecipeStep, ctx: StepContext): ResolvedStep {
  const base = baseSetup(st.source, ctx);
  let setup: PracticeSetup = {
    ...base,
    seed:
      base.sort === "random" || base.sort === "weighted-random"
        ? ctx.seed
        : base.seed,
    session: { ...DEFAULT_SESSION, ...base.session },
  };
  const q = withSetup(new URLSearchParams(), setup);
  for (const [k, v] of new URLSearchParams(st.options)) q.set(k, v);
  if (st.fade.style !== "lines") q.set("fstyle", st.fade.style);
  q.set("fade", String(st.fade.level));
  const pin = (ids: string[]) => {
    q.delete("ids");
    if (ids.length) q.set("ids", ids.join(","));
    q.set("size", "all");
  };
  let queue: string[] = [];
  switch (st.mode) {
    case "sprint":
    case "symbol-drill": {
      q.set("pmode", st.mode);
      q.set(
        "stream",
        st.size.kind === "seconds" ? `${st.size.n}s` : String(st.size.n),
      );
      q.delete("size");
      setup = decodeSetup(q);
      queue =
        st.mode === "symbol-drill"
          ? ["drill"]
          : selectSnippets(
              ctx.snippets,
              {
                ...setup,
                filters:
                  Object.keys(setup.filters).length > 0
                    ? setup.filters
                    : {
                        kinds: {
                          values: { idiom: "include", gotcha: "include" },
                          mode: "any",
                        },
                        typedLines: { max: 6 },
                      },
                session: { ...setup.session, size: { kind: "all" } },
              },
              ctx.env,
            ).queue;
      break;
    }
    case "due-reviews": {
      const n = st.size.kind === "count" ? st.size.n : ctx.today.due.length;
      const hidden = hiddenIds(ctx);
      queue = ctx.pinned
        ? [ctx.pinned]
        : ctx.today.due.filter((id) => !hidden.has(id)).slice(0, n);
      pin(queue);
      break;
    }
    case "new-cards": {
      const n = Math.min(
        st.size.kind === "count" ? st.size.n : ctx.sr.newPerDay,
        ctx.today.newLeft,
      );
      queue = ctx.pinned ? [ctx.pinned] : newCards(ctx, n);
      pin(queue);
      break;
    }
    case "drill-redo":
    case "drill-due":
    case "drill-new":
    case "recall-easy": {
      const n =
        st.size.kind === "count"
          ? st.size.n
          : st.mode === "drill-new"
            ? ctx.sr.newDrillsPerDay
            : 25;
      queue =
        st.mode === "drill-redo"
          ? drillsToRedo(ctx, n)
          : st.mode === "drill-due"
            ? dueDrills(ctx, n)
            : st.mode === "drill-new"
              ? newDrills(ctx, n)
              : easyRecall(ctx, n);
      // easy problems are recalled, not copied (D4.1: "at recall fade")
      if (st.mode === "recall-easy" && st.fade.level === "auto")
        q.set("fade", "3");
      pin(queue);
      break;
    }
    case "questions": {
      // S7: a question session; "up to today's limit" leaves the count to
      // the plan (due concepts, the new-concept budget)
      q.set("pmode", "questions");
      const n = st.size.kind === "count" ? st.size.n : 1000;
      q.set("size", String(n));
      q.delete("fade");
      setup = decodeSetup(q);
      const items = ctx.questions?.plan(setup.session.questions ?? {}, n) ?? [];
      queue = [...new Set(items.map((i) => i.conceptId))];
      break;
    }
    case "solve": {
      // S5: problems solved from blank, graded by their tests
      q.set("pmode", "solve");
      if (ctx.pinned) {
        queue = [ctx.pinned];
        pin(queue);
      } else {
        q.set("size", sizeQuery(st.size));
        setup = decodeSetup(q);
        queue = selectSnippets(ctx.snippets, setup, ctx.env).queue.filter(
          (id) => ctx.snippets.find((s) => s.id === id)?.hasPrefill,
        );
        pin(queue);
      }
      break;
    }
    case "chunk-worst": {
      q.set("pmode", "chunk");
      if (!q.has("clean")) q.set("clean", "3");
      const id =
        ctx.pinned ?? (st.source === "auto" ? weakestReviewedToday(ctx) : null);
      if (id) {
        queue = [id];
        pin(queue);
      } else if (st.source === "auto") {
        // nothing reviewed today: nothing to take the worst lines of
        queue = [];
        pin(queue);
      } else {
        setup = decodeSetup(q);
        queue = selectSnippets(ctx.snippets, setup, ctx.env).queue.slice(
          0,
          st.size.kind === "count" ? st.size.n : 1,
        );
        pin(queue);
      }
      break;
    }
    case "normal":
    case "cloze": {
      if (st.mode === "cloze") q.set("pmode", "cloze");
      if (ctx.pinned) {
        queue = [ctx.pinned];
        pin(queue);
        if (st.size.kind === "seconds") q.set("size", sizeQuery(st.size));
      } else {
        q.set("size", sizeQuery(st.size));
        setup = decodeSetup(q);
        queue = selectSnippets(ctx.snippets, setup, ctx.env).queue;
        // a counted step pins what it picked; a timed one runs its filters
        // for its time (review finding: it used to pin a single snippet)
        if (st.size.kind !== "seconds") pin(queue);
      }
      break;
    }
  }
  const query = q.toString();
  return { query, setup: decodeSetup(q), queue, empty: queue.length === 0 };
}

/** Deep dive: the one unit chosen when the recipe starts (its first step's source). */
export function pickOne(data: RecipeData, ctx: StepContext): string | null {
  const first = data.steps[0];
  if (!first) return null;
  const r = resolveStep(first, { ...ctx, pinned: null });
  return r.queue[0] ?? null;
}

// ---- the step editor (the setup drawer's controls) ------------------------------

/** URL keys of session settings: a step's options. Everything else is its source's filters and order. */
const SESSION_KEYS = new Set([
  "size",
  "repeat",
  "until",
  "fade",
  "mode",
  "preset",
  "look",
  "prefill",
  "notes",
  "promptpanel",
  "pmode",
  "chunk",
  "clean",
  "fstyle",
  "cloze",
  "density",
  "showlen",
  "stream",
  "drillmix",
  "drillk",
  "cap",
]);
/** set by the step itself (its mode, size and fade), never kept in its options */
const STEP_OWNED = new Set([
  "size",
  "fade",
  "fstyle",
  "pmode",
  "stream",
  "chunk",
]);

/** The practice mode whose options a step shows (worst lines are a chunk). */
export const STEP_PRACTICE_MODE: Record<RecipeMode, PracticeMode> = {
  normal: "normal",
  sprint: "sprint",
  cloze: "cloze",
  "symbol-drill": "symbol-drill",
  "chunk-worst": "chunk",
  "due-reviews": "normal",
  "new-cards": "normal",
  "drill-redo": "normal",
  "drill-due": "normal",
  "drill-new": "normal",
  "recall-easy": "normal",
  questions: "questions",
  solve: "solve",
};

/** The setup the step editor shows: its own filters (a custom source) and its options. */
export function stepSetup(st: RecipeStep): PracticeSetup {
  const q = new URLSearchParams(
    st.source.startsWith("q:") ? st.source.slice(2) : "",
  );
  for (const [k, v] of new URLSearchParams(st.options)) q.set(k, v);
  const setup = decodeSetup(q);
  const mode = STEP_PRACTICE_MODE[st.mode];
  return {
    ...setup,
    session: {
      ...setup.session,
      ...(mode === "normal" ? {} : { practiceMode: mode }),
    },
  };
}

/**
 * An edited setup back into the step: filters and order into its source
 * (when it is a custom one), session settings into its options. The step's
 * own mode, size and fade stay as they are.
 */
export function withStepSetup(
  st: RecipeStep,
  setup: PracticeSetup,
): RecipeStep {
  const src = new URLSearchParams();
  const opt = new URLSearchParams();
  for (const [k, v] of withSetup(new URLSearchParams(), setup)) {
    if (STEP_OWNED.has(k)) continue;
    (SESSION_KEYS.has(k) ? opt : src).set(k, v);
  }
  // a step's own cloze and drill settings stay explicit even when they equal
  // the built-in defaults, so your mode defaults (Settings) don't override them
  const { cloze, drill } = setup.session;
  if (cloze) {
    opt.set("cloze", cloze.strategies.join(",") || "none");
    opt.set("density", cloze.density);
    opt.set("showlen", cloze.showLength ? "1" : "0");
  }
  if (drill) {
    opt.set("drillmix", String(Math.round(drill.realShare * 100)));
    opt.set("drillk", String(drill.k));
  }
  return {
    ...st,
    source: st.source.startsWith("q:") ? `q:${src.toString()}` : st.source,
    options: opt.toString(),
  };
}

/** "Use last setup": the setup you practised last, as this step's filters and options. */
export function stepFromLastSetup(
  st: RecipeStep,
  lastQuery: string,
): RecipeStep {
  return withStepSetup(
    { ...st, source: "q:" },
    decodeSetup(new URLSearchParams(lastQuery)),
  );
}

/** A new step in the recipe editor. */
export const NEW_STEP: RecipeStep = {
  mode: "normal",
  source: "auto",
  size: { kind: "count", n: 5 },
  fade: { style: "lines", level: "auto" },
  options: "",
  skipIfEmpty: true,
};

/** Moves item `from` to index `to` (pure). */
export function moveStep<T>(list: readonly T[], from: number, to: number): T[] {
  if (from === to || to < 0 || to >= list.length) return [...list];
  const next = [...list];
  const [it] = next.splice(from, 1);
  next.splice(to, 0, it!);
  return next;
}

// ---- estimates -----------------------------------------------------------------------

/** Average active time of a whole attempt (default 45 s). */
export function averageAttemptMs(
  history: readonly AttemptRecord[],
  snippets: readonly Pick<IndexedSnippet, "id" | "kind">[] = [],
): number {
  // whole snippets in an ordinary session (a sprint item is far shorter);
  // drills are a line or two and their steps have their own estimate, so
  // they would only drag the average down (found in the real-Chrome check)
  const drills = new Set(
    snippets.filter((s) => s.kind === "drill").map((s) => s.id),
  );
  const whole = history
    .filter(
      (a) =>
        a.completed &&
        isWholeAttempt(a) &&
        (a.mode ?? "normal") === "normal" &&
        !drills.has(a.snippetId),
    )
    .slice(-200);
  if (whole.length === 0) return 45_000;
  return whole.reduce((n, a) => n + a.activeMs, 0) / whole.length;
}

export function estimateStepMs(
  st: RecipeStep,
  ctx: StepContext,
  perAttempt: number,
): number {
  if (st.size.kind === "seconds") return st.size.n * 1000;
  const n = st.size.kind === "limit" ? Number.POSITIVE_INFINITY : st.size.n;
  switch (st.mode) {
    case "due-reviews":
      return Math.min(n, ctx.today.due.length) * perAttempt;
    case "new-cards":
      return Math.min(n, ctx.today.newLeft) * perAttempt;
    case "chunk-worst":
      return st.size.n * 3 * perAttempt * 0.4;
    case "drill-redo":
    case "drill-due":
    case "drill-new":
      // a drill is a line or two: about 15 s each
      return Math.min(n, 25) * 15_000;
    case "recall-easy":
      return st.size.n * perAttempt;
    case "questions": {
      // about 40 s a question; a new concept is three of them
      const due = ctx.questions?.due ?? 0;
      const fresh = ctx.questions?.newLeft ?? 0;
      const src = new URLSearchParams(
        st.source.startsWith("q:") ? st.source.slice(2) : "",
      );
      const states = (src.get("qstate") ?? "").split(",");
      const items =
        states.includes("due") && !states.includes("new")
          ? due
          : states.includes("new")
            ? fresh * 3
            : due + fresh * 3;
      return Math.min(n, items) * 40_000;
    }
    case "solve":
      return st.size.n * 8 * 60_000;
    case "cloze":
      return st.size.n * perAttempt * 0.5;
    case "sprint":
    case "symbol-drill":
      return st.size.n * 8_000;
    case "normal":
      return st.size.n * perAttempt;
  }
}

export function estimateMs(
  data: RecipeData,
  ctx: StepContext,
  perAttempt: number,
): number {
  return data.steps.reduce((n, s) => n + estimateStepMs(s, ctx, perAttempt), 0);
}

// ---- the run -------------------------------------------------------------------------

export type StepResult = {
  skipped: boolean;
  attemptIds: string[];
  /** a sprint or drill step: its summary id */
  sprintId?: string;
};

export type RecipeRun = {
  v: 1;
  id: string;
  recipeId: string;
  name: string;
  data: RecipeData;
  /** Deep dive's unit */
  pinned: string | null;
  index: number;
  /** "next": the interstitial before step `index`; "running": it is on */
  phase: "next" | "running" | "done";
  /** the running step's query (fixed when it starts, so a resume repeats it) */
  query: string | null;
  /** the running step's practice run id (Phase 1's last session, for a resume) */
  stepRunId: string | null;
  /** a timed stream step: ms already used before a reload (resume keeps the rest) */
  streamUsedMs: number;
  results: StepResult[];
  startedAt: string;
  finishedAt: string | null;
};

export const recipeRunSchema = z.object({
  v: z.literal(1),
  id: z.string(),
  recipeId: z.string(),
  name: z.string(),
  data: recipeSchema,
  pinned: z.string().nullable(),
  index: z.number().int().min(0),
  phase: z.enum(["next", "running", "done"]),
  query: z.string().nullable(),
  stepRunId: z.string().nullable(),
  streamUsedMs: z.number().min(0),
  results: z.array(
    z.object({
      skipped: z.boolean(),
      attemptIds: z.array(z.string()),
      sprintId: z.string().optional(),
    }),
  ),
  startedAt: z.string(),
  finishedAt: z.string().nullable(),
});

export function startRecipe(
  recipe: { id: string; name: string; data: RecipeData },
  id: string,
  now: number,
  pinned: string | null,
): RecipeRun {
  return {
    v: 1,
    id,
    recipeId: recipe.id,
    name: recipe.name,
    data: recipe.data,
    pinned,
    index: 0,
    phase: "next",
    query: null,
    stepRunId: null,
    streamUsedMs: 0,
    results: [],
    startedAt: new Date(now).toISOString(),
    finishedAt: null,
  };
}

export function beginStep(
  run: RecipeRun,
  query: string,
  stepRunId: string | null,
): RecipeRun {
  return { ...run, phase: "running", query, stepRunId, streamUsedMs: 0 };
}

/** The step is over (or skipped): on to the next interstitial, or done. */
export function endStep(
  run: RecipeRun,
  result: StepResult,
  now: number,
): RecipeRun {
  const results = [...run.results, result];
  const index = run.index + 1;
  const done = index >= run.data.steps.length;
  return {
    ...run,
    results,
    index,
    phase: done ? "done" : "next",
    query: null,
    stepRunId: null,
    streamUsedMs: 0,
    finishedAt: done ? new Date(now).toISOString() : null,
  };
}

export function stepLabel(st: RecipeStep): string {
  const size =
    st.size.kind === "limit"
      ? "up to today's limit"
      : st.size.kind === "seconds"
        ? st.size.n >= 120
          ? `${Math.round(st.size.n / 60)} min`
          : `${st.size.n} s`
        : `${st.size.n} item${st.size.n === 1 ? "" : "s"}`;
  const cap = /^(\d+)m$/.exec(new URLSearchParams(st.options).get("cap") ?? "");
  return `${RECIPE_MODE_LABELS[st.mode]} · ${size}${cap ? ` · ${cap[1]} min cap` : ""}`;
}

/** The whole recipe's numbers, from its attempts. */
/**
 * The end-of-recipe summary, one row per step. A typing step counts its
 * attempts with speed and accuracy; a questions step its answered questions
 * and how many were right on the first submission; a solve step its
 * solutions and how many passed the tests (the question track).
 */
export function recipeSummary(
  run: RecipeRun,
  history: readonly AttemptRecord[],
  questionAttempts: readonly QuestionAttempt[] = [],
) {
  const byId = new Map(history.map((a) => [a.id, a]));
  const byQuestionId = new Map(questionAttempts.map((a) => [a.id, a]));
  const steps = run.data.steps.map((st, i) => {
    const r = run.results[i];
    const ids = r?.attemptIds ?? [];
    const base = { label: stepLabel(st), skipped: r?.skipped ?? true };
    if (st.mode === "questions") {
      const answered = ids
        .map((id) => byQuestionId.get(id))
        .filter((a): a is QuestionAttempt => !!a && a.kind === "answer");
      return {
        ...base,
        kind: "questions" as const,
        attempts: answered.length,
        right: answered.filter((a) => a.ok).length,
        activeMs: answered.reduce((n, a) => n + a.submitMs, 0),
        cpm: 0,
        accuracy: null,
      };
    }
    const atts = ids
      .map((id) => byId.get(id))
      .filter((a): a is AttemptRecord => !!a);
    const ms = atts.reduce((n, a) => n + a.activeMs, 0);
    if (st.mode === "solve")
      return {
        ...base,
        kind: "solve" as const,
        attempts: atts.length,
        right: atts.filter((a) => a.solve?.ok).length,
        activeMs: ms,
        cpm: 0,
        accuracy: null,
      };
    const chars = atts.reduce((n, a) => n + a.effectiveChars, 0);
    const content = atts.reduce((n, a) => n + a.contentKeystrokes, 0);
    const correct = atts.reduce((n, a) => n + a.correctKeystrokes, 0);
    return {
      ...base,
      kind: "typing" as const,
      attempts: atts.length,
      right: 0,
      activeMs: ms,
      cpm: ms > 0 ? (chars / ms) * 60_000 : 0,
      accuracy: content > 0 ? correct / content : null,
    };
  });
  const all = steps.filter((s) => !s.skipped);
  const ms = all.reduce((n, s) => n + s.activeMs, 0);
  return {
    steps,
    attempts: all.reduce((n, s) => n + s.attempts, 0),
    activeMs: ms,
  };
}
