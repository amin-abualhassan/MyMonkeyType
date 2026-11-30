/**
 * Practice selection (§5.1): filters, sorts and session settings, as pure
 * data and pure functions. Shared by the setup drawer, the library, quick
 * picks, presets and decks. Ignored filters are simply absent.
 */
import type { AttemptRecord, PracticeMode } from "../data/schema.ts";
import type { FadeStyle } from "../engine/fade-styles.ts";
import type { DerivedCard } from "../practice/srs.ts";
import { prng } from "../engine/fade.ts";
import type { SnippetStats } from "../practice/stats.ts";
import { weaknessScore } from "../practice/weakness.ts";
import type { IndexedSnippet } from "./types.ts";

// ---- filters ----------------------------------------------------------------

export type ChipState = "include" | "exclude";
/** Include/exclude chips plus an any/all switch for multi-value fields. */
export type ChipFilter = { values: Record<string, ChipState>; mode: "any" | "all" };
export type Range = { min?: number; max?: number };
export type YesNo = "yes" | "no";

export type PracticeFilters = {
  // content
  kinds?: ChipFilter;
  paths?: ChipFilter;
  topics?: ChipFilter;
  patterns?: ChipFilter;
  structures?: ChipFilter;
  tags?: ChipFilter;
  difficulty?: ChipFilter;
  sources?: ChipFilter;
  problemNumber?: Range;
  typedLines?: Range;
  chars?: Range;
  hasPrompt?: YesNo;
  hasPrefill?: YesNo;
  hasVariants?: YesNo;
  /** case-insensitive; matches title, prompt, notes and code */
  text?: string;
  /** only these snippets */
  ids?: string[];
  // history
  practised?: "never" | "practised";
  lastPractised?: { after?: string; before?: string; olderThanDays?: number };
  attempts?: Range;
  bestAccuracy?: Range;
  lastAccuracy?: Range;
  avgAccuracy?: Range;
  bestCpm?: Range;
  lastCpm?: Range;
  bestTimeSec?: Range;
  trend?: ChipFilter;
  /** errors per 100 characters */
  mistakeRate?: Range;
  /** hints per attempt */
  hintRate?: Range;
  /** values "none", "0", "1", "2", "3" */
  mastered?: ChipFilter;
  starred?: YesNo;
  flagged?: YesNo;
  /** hidden snippets are excluded unless this is "yes" (only hidden) or "any" */
  hidden?: YesNo | "any";
  changedSinceLast?: YesNo;
  // Phase 2
  /** chunks (P2-2): some line's worst-lines score is above the threshold */
  struggling?: YesNo;
  // spaced repetition (P2-5.3)
  /** values new, learning, review, suspended, buried */
  srState?: ChipFilter;
  due?: DueFilter;
  /** percent */
  retrievability?: Range;
  /** days */
  stability?: Range;
  lapses?: Range;
  // Phase 2.5 drills
  /** values write, predict, fix, translate, resolve */
  drillTypes?: ChipFilter;
  /** values: drill set ids (drill file ids) */
  drillSets?: ChipFilter;
  /** solid = clean recalls on 2 different days */
  solid?: YesNo;
};

/** P2-5.3: due now / today / in the next N days / overdue by more than N days. */
export type DueFilter =
  | { kind: "now" }
  | { kind: "today" }
  | { kind: "next"; days: number }
  | { kind: "overdue"; days: number };

export const SR_STATES = ["new", "learning", "review", "suspended", "buried"] as const;

/** What filters and sorts know about a snippet beyond its metadata. */
export type SnippetContext = {
  stats: SnippetStats | null;
  starred: boolean;
  flagged: boolean;
  hidden: boolean;
  /** some snippet is a variant of this one, or this is a variant */
  hasVariants: boolean;
  /** P2-2: a line struggles (worst-lines score above the threshold) */
  struggling?: boolean;
  /** P2-5: the spaced-repetition card now (null = not known) */
  card?: DerivedCard | null;
  /** Phase 2.5: a drill with clean recalls on 2 different days */
  solid?: boolean;
};

export type FilterEnv = {
  now: number;
  context: (s: IndexedSnippet) => SnippetContext;
};

function chipMatch(f: ChipFilter | undefined, values: readonly string[]): boolean {
  if (!f) return true;
  const entries = Object.entries(f.values);
  const include = entries.filter(([, s]) => s === "include").map(([v]) => v);
  const exclude = entries.filter(([, s]) => s === "exclude").map(([v]) => v);
  if (exclude.some((v) => values.includes(v))) return false;
  if (include.length === 0) return true;
  return f.mode === "all"
    ? include.every((v) => values.includes(v))
    : include.some((v) => values.includes(v));
}

function inRange(r: Range | undefined, value: number | null | undefined): boolean {
  if (!r || (r.min === undefined && r.max === undefined)) return true;
  if (value === null || value === undefined) return false;
  return (r.min === undefined || value >= r.min) && (r.max === undefined || value <= r.max);
}

function yesNo(f: YesNo | undefined, value: boolean): boolean {
  return f === undefined || (f === "yes") === value;
}

/** Folder path and all its parents: "algorithms/graph" -> ["algorithms", "algorithms/graph"]. */
export function pathFacets(path: string): string[] {
  const parts = path.split("/");
  return parts.map((_, i) => parts.slice(0, i + 1).join("/"));
}

const DAY = 24 * 60 * 60 * 1000;
const pct = (x: number | undefined) => (x === undefined ? undefined : x * 100);

export function matches(s: IndexedSnippet, f: PracticeFilters, env: FilterEnv): boolean {
  const ctx = env.context(s);
  const st = ctx.stats;
  if (f.ids && f.ids.length > 0 && !f.ids.includes(s.id)) return false;
  // hidden snippets are out unless asked for
  if (f.hidden === undefined ? ctx.hidden : f.hidden !== "any" && !yesNo(f.hidden, ctx.hidden)) {
    if (!(f.ids && f.ids.includes(s.id))) return false;
  }
  if (!chipMatch(f.kinds, [s.kind])) return false;
  if (!chipMatch(f.paths, pathFacets(s.path))) return false;
  if (!chipMatch(f.topics, s.topics)) return false;
  if (!chipMatch(f.patterns, s.patterns)) return false;
  if (!chipMatch(f.structures, s.structures)) return false;
  if (!chipMatch(f.tags, s.tags)) return false;
  if (!chipMatch(f.difficulty, [s.difficulty])) return false;
  if (!chipMatch(f.sources, s.sources)) return false;
  if (!inRange(f.problemNumber, s.leetcode?.id)) return false;
  if (!inRange(f.typedLines, s.typedLines)) return false;
  if (!inRange(f.chars, s.effectiveChars)) return false;
  if (!yesNo(f.hasPrompt, s.prompt !== null)) return false;
  if (!yesNo(f.hasPrefill, s.hasPrefill)) return false;
  if (!yesNo(f.hasVariants, ctx.hasVariants)) return false;
  if (f.text && f.text.trim()) {
    const q = f.text.trim().toLowerCase();
    const hay = [s.title, s.prompt ?? "", s.notes ?? "", s.prefill, s.target, s.id].join("\n").toLowerCase();
    if (!hay.includes(q)) return false;
  }
  // history
  if (f.practised === "never" && st) return false;
  if (f.practised === "practised" && !st) return false;
  if (f.lastPractised) {
    const { after, before, olderThanDays } = f.lastPractised;
    const at = st?.lastPractisedAt ?? null;
    if (after !== undefined && (at === null || at < Date.parse(after))) return false;
    if (before !== undefined && (at === null || at > Date.parse(before) + DAY - 1)) return false;
    if (olderThanDays !== undefined && at !== null && env.now - at < olderThanDays * DAY) return false;
  }
  if (!inRange(f.attempts, st?.attempts ?? 0)) return false;
  if (!inRange(f.bestAccuracy, pct(st?.bestAccuracy))) return false;
  if (!inRange(f.lastAccuracy, pct(st?.lastAccuracy))) return false;
  if (!inRange(f.avgAccuracy, pct(st?.avgAccuracy))) return false;
  if (!inRange(f.bestCpm, st?.bestCpm)) return false;
  if (!inRange(f.lastCpm, st?.lastCpm)) return false;
  if (!inRange(f.bestTimeSec, st?.bestTimeMs === null || st === null ? null : st.bestTimeMs / 1000)) {
    return false;
  }
  if (f.trend && !chipMatch(f.trend, st?.trend ? [st.trend] : [])) return false;
  if (!inRange(f.mistakeRate, st?.mistakeRate)) return false;
  if (!inRange(f.hintRate, st?.hintRate)) return false;
  if (f.mastered && !chipMatch(f.mastered, [st && st.mastered >= 0 ? String(st.mastered) : "none"])) {
    return false;
  }
  if (!yesNo(f.starred, ctx.starred)) return false;
  if (!yesNo(f.flagged, ctx.flagged)) return false;
  if (f.changedSinceLast && !yesNo(f.changedSinceLast, st?.changedSinceLast ?? false)) return false;
  if (f.struggling && !yesNo(f.struggling, ctx.struggling ?? false)) return false;
  // spaced repetition
  const card = ctx.card ?? null;
  if (f.srState && !chipMatch(f.srState, [card?.state ?? "new"])) return false;
  if (f.due && !dueMatch(f.due, card, env.now)) return false;
  if (!inRange(f.retrievability, card?.retrievability == null ? null : card.retrievability * 100)) return false;
  if (!inRange(f.stability, card?.stability ?? null)) return false;
  if (!inRange(f.lapses, card ? card.lapses : 0)) return false;
  // drills
  if (!chipMatch(f.drillTypes, s.drillType ? [s.drillType] : [])) return false;
  if (!chipMatch(f.drillSets, s.kind === "drill" ? [s.fileId] : [])) return false;
  if (!yesNo(f.solid, ctx.solid ?? false)) return false;
  return true;
}

function dueMatch(f: DueFilter, card: DerivedCard | null, now: number): boolean {
  if (!card || card.state !== "review" || card.due === null) return false;
  switch (f.kind) {
    case "now":
      return card.due <= now;
    case "today": {
      const d = new Date(now);
      return card.due < new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
    }
    case "next":
      return card.due <= now + f.days * DAY;
    case "overdue":
      return card.due <= now - f.days * DAY;
  }
}

// ---- sorting ------------------------------------------------------------------

export const SORTS = [
  "random",
  "weighted-random",
  "weakest",
  "least-recent",
  "never-first",
  "shortest",
  "longest",
  "difficulty",
  "curriculum",
  "alphabetical",
  // spaced repetition (P2-5.3)
  "due",
  "retrievability",
] as const;
export type SortKey = (typeof SORTS)[number];

export const SORT_LABELS: Record<SortKey, string> = {
  random: "random",
  "weighted-random": "weighted random (weak first, mostly)",
  weakest: "weakest first",
  "least-recent": "least recently practised",
  "never-first": "never practised first",
  shortest: "shortest first",
  longest: "longest first",
  difficulty: "difficulty",
  curriculum: "curriculum order",
  alphabetical: "alphabetical",
  due: "due first, then by retrievability",
  retrievability: "lowest retrievability",
};

const DIFFICULTY_RANK = { easy: 0, medium: 1, hard: 2 } as const;

export function sortSnippets(
  list: readonly IndexedSnippet[],
  sort: SortKey,
  env: FilterEnv,
  seed: number,
): IndexedSnippet[] {
  const out = [...list];
  const ctx = new Map(out.map((s) => [s.id, env.context(s)]));
  const last = (s: IndexedSnippet) => ctx.get(s.id)!.stats?.lastPractisedAt ?? -Infinity;
  const weak = (s: IndexedSnippet) => weaknessScore(ctx.get(s.id)!.stats, env.now);
  const byOrder = (a: IndexedSnippet, b: IndexedSnippet) => a.order - b.order;
  switch (sort) {
    case "random": {
      const rand = prng(seed);
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [out[i], out[j]] = [out[j]!, out[i]!];
      }
      return out;
    }
    case "weighted-random": {
      // weighted sampling without replacement (Efraimidis-Spirakis keys)
      const rand = prng(seed);
      const keyed = out.map((s) => ({ s, k: Math.pow(rand(), 1 / (weak(s) + 0.05)) }));
      return keyed.sort((a, b) => b.k - a.k).map((x) => x.s);
    }
    case "weakest":
      return out.sort((a, b) => weak(b) - weak(a) || byOrder(a, b));
    case "least-recent":
      return out.sort((a, b) => last(a) - last(b) || byOrder(a, b));
    case "never-first":
      return out.sort(
        (a, b) => Number(last(a) !== -Infinity) - Number(last(b) !== -Infinity) || byOrder(a, b),
      );
    case "shortest":
      return out.sort((a, b) => a.effectiveChars - b.effectiveChars || byOrder(a, b));
    case "longest":
      return out.sort((a, b) => b.effectiveChars - a.effectiveChars || byOrder(a, b));
    case "difficulty":
      return out.sort((a, b) => DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty] || byOrder(a, b));
    case "curriculum":
      return out.sort(byOrder);
    case "alphabetical":
      return out.sort((a, b) => a.title.localeCompare(b.title) || byOrder(a, b));
    case "due": {
      // due cards first (earliest first, then least retrievable), then the rest
      const key = (s: IndexedSnippet) => {
        const c = ctx.get(s.id)!.card;
        return c && c.state === "review" && c.due !== null ? c.due : Infinity;
      };
      const r = (s: IndexedSnippet) => ctx.get(s.id)!.card?.retrievability ?? 2;
      return out.sort((a, b) => key(a) - key(b) || r(a) - r(b) || byOrder(a, b));
    }
    case "retrievability": {
      const r = (s: IndexedSnippet) => ctx.get(s.id)!.card?.retrievability ?? 2;
      return out.sort((a, b) => r(a) - r(b) || byOrder(a, b));
    }
  }
}

// ---- sessions -----------------------------------------------------------------

import type { QuestionSource } from "../practice/question-session.ts";

export type SessionSize =
  | { kind: "count"; n: number }
  | { kind: "minutes"; n: number }
  | { kind: "all" };

export type SessionSettings = {
  size: SessionSize;
  /** type each snippet this many times */
  repeatEach: number;
  /** keep repeating a snippet until an attempt reaches this accuracy (0..1); null = off */
  repeatUntilAccuracy: number | null;
  fade: "auto" | 0 | 1 | 2 | 3;
  mistakeMode: "current" | "strict" | "free";
  editorPreset: string;
  appearancePreset: string;
  prefill: boolean;
  notes: "after" | "before" | "off";
  promptPanel: boolean;
  // ---- Phase 2 (optional: presets saved before Phase 2 stay valid) ----
  /** how to practise (P2-2..P2-4); absent = normal */
  practiceMode?: PracticeMode;
  /** chunk: target lines (0-based, inclusive); absent = the worst lines */
  chunk?: { first: number; last: number } | null;
  /** repeat until this many clean attempts in a row (98%+, no hints) */
  repeatUntilClean?: number | null;
  /** P2-1.3; absent = lines */
  fadeStyle?: FadeStyle;
  cloze?: ClozeSettings;
  /** sprints and symbol drills: a time or an item count */
  stream?: StreamSize;
  drill?: DrillSettings;
  /** P2-6 Interview mode: an attempt ends as it is after this many seconds from its first key */
  attemptCap?: number | null;
  /** question track (practice mode "questions"): which concepts and questions */
  questions?: QuestionSource;
};

export const CLOZE_STRATEGIES = ["api", "args", "conditions", "returns", "operators", "lines", "authored"] as const;
export type ClozeStrategy = (typeof CLOZE_STRATEGIES)[number];
export type ClozeDensity = "low" | "medium" | "high";
export type ClozeSettings = { strategies: ClozeStrategy[]; density: ClozeDensity; showLength: boolean };
export const DEFAULT_CLOZE: ClozeSettings = { strategies: [...CLOZE_STRATEGIES], density: "medium", showLength: true };

export type StreamSize = { kind: "seconds"; n: number } | { kind: "items"; n: number };
export const STREAM_SECONDS = [15, 30, 60, 120] as const;
export const STREAM_ITEMS = [10, 25, 50] as const;
export const DEFAULT_STREAM: StreamSize = { kind: "seconds", n: 60 };

export type DrillSettings = { realShare: number; k: number };
export const DEFAULT_DRILL: DrillSettings = { realShare: 0.7, k: 8 };

/** A clean attempt (P2-2): 98% or better, no hints. */
export const CLEAN_ACCURACY = 0.98;

export function practiceModeOf(s: SessionSettings): PracticeMode {
  return s.practiceMode ?? "normal";
}

/** Safety cap for "repeat until accuracy X". */
export const MAX_REPEATS = 10;

export const DEFAULT_SESSION: SessionSettings = {
  size: { kind: "count", n: 10 },
  repeatEach: 1,
  repeatUntilAccuracy: null,
  fade: "auto",
  mistakeMode: "current",
  editorPreset: "current",
  appearancePreset: "current",
  prefill: true,
  notes: "after",
  promptPanel: true,
};

export type PracticeSetup = {
  filters: PracticeFilters;
  sort: SortKey;
  session: SessionSettings;
  seed: number;
};

export const DEFAULT_SETUP: PracticeSetup = {
  filters: {},
  sort: "curriculum",
  session: DEFAULT_SESSION,
  seed: 1,
};

/** Filter, sort and cut to the session size (a minutes session queues everything). */
export function selectSnippets(
  all: readonly IndexedSnippet[],
  setup: PracticeSetup,
  env: FilterEnv,
): { matching: IndexedSnippet[]; queue: string[] } {
  // D4.2: fill in the blanks leaves drills out (they are recall tasks
  // already) unless the filters ask for drills or name them
  const skipDrills =
    setup.session.practiceMode === "cloze" &&
    setup.filters.kinds?.values["drill"] !== "include" &&
    !(setup.filters.ids && setup.filters.ids.length > 0);
  const matching = sortSnippets(
    all.filter(
      (s) =>
        matches(s, setup.filters, env) && !(skipDrills && s.kind === "drill"),
    ),
    setup.sort,
    env,
    setup.seed,
  );
  const ids = matching.map((s) => s.id);
  const queue = setup.session.size.kind === "count" ? ids.slice(0, setup.session.size.n) : ids;
  return { matching, queue };
}

/** Context for filters from history and user marks. */
export function contextFor(
  snippets: readonly IndexedSnippet[],
  statsById: ReadonlyMap<string, SnippetStats>,
  marks: { stars: readonly string[]; flags: readonly string[]; hidden: readonly string[] },
  /** Phase 2 derived data (P2-2 struggling lines, P2-5 cards) */
  extra: {
    struggling?: ReadonlySet<string>;
    card?: (id: string) => DerivedCard | null;
    /** Phase 2.5: drills that are solid */
    solid?: ReadonlySet<string>;
  } = {},
): (s: IndexedSnippet) => SnippetContext {
  const variants = new Set<string>();
  for (const s of snippets) {
    if (s.variantOf) {
      variants.add(s.id);
      variants.add(s.variantOf);
    }
  }
  return (s) => ({
    stats: statsById.get(s.id) ?? null,
    starred: marks.stars.includes(s.id),
    flagged: marks.flags.includes(s.id),
    hidden: marks.hidden.includes(s.id),
    hasVariants: variants.has(s.id) || variants.has(s.fileId),
    struggling: extra.struggling?.has(s.id) ?? false,
    card: extra.card ? extra.card(s.id) : null,
    solid: extra.solid?.has(s.id) ?? false,
  });
}

export type { AttemptRecord };
