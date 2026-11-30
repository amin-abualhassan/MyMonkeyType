/**
 * Spaced repetition (docs/PLAN_PHASE2.md P2-5), derived from history.
 *
 * One card per practice unit. Its state is never stored: it is replayed from
 * the attempts (and the user's card actions) by pure functions, with FSRS
 * from `ts-fsrs` doing the scheduling.
 *
 * - new: never practised;
 * - learning: practised, not yet mastered at lines level 2 (Phase 1's
 *   mastery and auto fade drive it; its attempts are not reviews);
 * - review: mastered at level 2; the card enters FSRS with its first review
 *   at the mastery moment, and every recall attempt after that is a review
 *   (only the first of a day counts, by default).
 */
import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  type Card,
  type Grade,
} from "ts-fsrs";
import type { AttemptRecord } from "../data/schema.ts";
import { countsForMastery, isWholeAttempt, modeOf } from "./attempt-kinds.ts";
import {
  DEFAULT_MASTERY,
  masteredLevel,
  type MasteryOptions,
} from "./mastery.ts";

// ---- settings ----------------------------------------------------------------

export type RatingThresholds = {
  /** below this accuracy: Again */
  againAccuracy: number;
  /** this many hints or more: Again */
  againHints: number;
  /** below this accuracy: Hard */
  hardAccuracy: number;
  /** at or above this accuracy (and the rest): Easy */
  easyAccuracy: number;
};

export type ReviewFade = "2" | "3" | "random";

/** Phase 2.5 drill rating rule (D2.5); every threshold configurable. */
export type DrillThresholds = {
  /** Again: time to the first key above this (ms) */
  againFirstKeyMs: number;
  /** Again: any single pause between keys above this (ms) */
  againHesitationMs: number;
  /** Again: accuracy below this */
  againAccuracy: number;
  /** Hard: accuracy below this */
  hardAccuracy: number;
  /** Hard: time to the first key above this (ms) */
  hardFirstKeyMs: number;
  /** Easy: 100% accuracy, first key below this (ms), and speed at your drill median */
  easyFirstKeyMs: number;
};

export type SrSettings = {
  retention: number;
  maxIntervalDays: number;
  newPerDay: number;
  reviewsPerDay: number;
  learnAheadMin: number;
  reviewFade: ReviewFade;
  thresholds: RatingThresholds;
  firstReviewOfDayOnly: boolean;
  /** where new cards come from (P2-5.4) */
  newSource: "curriculum" | "weakest-topics" | "preset";
  newPresetId: string | null;
  /** Phase 2.5: new drills a day (their own budget, apart from new problems) */
  newDrillsPerDay: number;
  drillThresholds: DrillThresholds;
  /** question track S5: solve from blank's Easy / Hard times (absent: the defaults) */
  solve?: { fastMs: number; slowMs: number };
};

/** S5 defaults: Easy under 5 minutes, Hard over 20 */
export const DEFAULT_SOLVE = { fastMs: 5 * 60_000, slowMs: 20 * 60_000 };

/**
 * S5: a solution written from blank (mode "solve") on its snippet's card:
 * Again when its tests fail or a hint / reveal was used, else by its time.
 */
export function rateSolve(
  a: { ok: boolean; hints: number; submitMs: number; revealed?: boolean },
  t: { fastMs: number; slowMs: number } = DEFAULT_SOLVE,
): Grade {
  if (!a.ok || a.hints > 0 || a.revealed) return Rating.Again;
  if (a.submitMs > t.slowMs) return Rating.Hard;
  if (a.submitMs < t.fastMs) return Rating.Easy;
  return Rating.Good;
}

const solveOf = (a: AttemptRecord) => ({
  ok: a.solve?.ok ?? false,
  hints: a.solve?.hints ?? 0,
  submitMs: a.solve?.submitMs ?? a.activeMs,
  ...(a.revealed ? { revealed: true } : {}),
});

export const DEFAULT_DRILL_THRESHOLDS: DrillThresholds = {
  againFirstKeyMs: 30_000,
  againHesitationMs: 30_000,
  againAccuracy: 0.9,
  hardAccuracy: 0.98,
  hardFirstKeyMs: 10_000,
  easyFirstKeyMs: 3_000,
};

/**
 * More time than this away from the window during a recall (review finding)
 * counts as looking it up: rated Again by either rule, never a clean recall.
 */
export const AWAY_LOOKUP_MS = 30_000;

export const DEFAULT_SR: SrSettings = {
  retention: 0.9,
  maxIntervalDays: 180,
  newPerDay: 8,
  reviewsPerDay: 60,
  learnAheadMin: 20,
  reviewFade: "3",
  thresholds: {
    againAccuracy: 0.85,
    againHints: 3,
    hardAccuracy: 0.95,
    easyAccuracy: 0.98,
  },
  firstReviewOfDayOnly: true,
  newSource: "curriculum",
  newPresetId: null,
  newDrillsPerDay: 8,
  drillThresholds: DEFAULT_DRILL_THRESHOLDS,
};

const num = (v: unknown, lo: number, hi: number, d: number) =>
  typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? v : d;

/** settings.srs in user.json, repaired field by field. */
export function srSettings(settings: Record<string, unknown>): SrSettings {
  const raw = (settings["srs"] ?? {}) as Record<string, unknown>;
  const t = (raw["thresholds"] ?? {}) as Record<string, unknown>;
  const d = DEFAULT_SR;
  return {
    retention: num(raw["retention"], 0.7, 0.99, d.retention),
    maxIntervalDays: num(raw["maxIntervalDays"], 1, 36500, d.maxIntervalDays),
    newPerDay: num(raw["newPerDay"], 0, 1000, d.newPerDay),
    reviewsPerDay: num(raw["reviewsPerDay"], 0, 10000, d.reviewsPerDay),
    learnAheadMin: num(raw["learnAheadMin"], 0, 1440, d.learnAheadMin),
    reviewFade: ["2", "3", "random"].includes(raw["reviewFade"] as string)
      ? (raw["reviewFade"] as ReviewFade)
      : d.reviewFade,
    thresholds: {
      againAccuracy: num(t["againAccuracy"], 0, 1, d.thresholds.againAccuracy),
      againHints: num(t["againHints"], 1, 100, d.thresholds.againHints),
      hardAccuracy: num(t["hardAccuracy"], 0, 1, d.thresholds.hardAccuracy),
      easyAccuracy: num(t["easyAccuracy"], 0, 1, d.thresholds.easyAccuracy),
    },
    firstReviewOfDayOnly:
      typeof raw["firstReviewOfDayOnly"] === "boolean"
        ? raw["firstReviewOfDayOnly"]
        : d.firstReviewOfDayOnly,
    newSource: ["curriculum", "weakest-topics", "preset"].includes(
      raw["newSource"] as string,
    )
      ? (raw["newSource"] as SrSettings["newSource"])
      : d.newSource,
    newPresetId:
      typeof raw["newPresetId"] === "string" ? raw["newPresetId"] : null,
    newDrillsPerDay: num(raw["newDrillsPerDay"], 0, 1000, d.newDrillsPerDay),
    drillThresholds: drillThresholds(raw["drillThresholds"]),
    ...solveSettings(settings["questions"]),
  };
}

/** settings.questions.solve (Settings → questions), when set. */
function solveSettings(q: unknown): {
  solve?: { fastMs: number; slowMs: number };
} {
  const s = (q as { solve?: Record<string, unknown> } | undefined)?.solve;
  if (!s) return {};
  return {
    solve: {
      fastMs: num(s["fastMs"], 0, 7_200_000, DEFAULT_SOLVE.fastMs),
      slowMs: num(s["slowMs"], 0, 7_200_000, DEFAULT_SOLVE.slowMs),
    },
  };
}

function drillThresholds(v: unknown): DrillThresholds {
  const t = (v ?? {}) as Record<string, unknown>;
  const d = DEFAULT_DRILL_THRESHOLDS;
  const ms = (k: keyof DrillThresholds) => num(t[k], 0, 3_600_000, d[k]);
  const acc = (k: keyof DrillThresholds) => num(t[k], 0, 1, d[k]);
  return {
    againFirstKeyMs: ms("againFirstKeyMs"),
    againHesitationMs: ms("againHesitationMs"),
    againAccuracy: acc("againAccuracy"),
    hardAccuracy: acc("hardAccuracy"),
    hardFirstKeyMs: ms("hardFirstKeyMs"),
    easyFirstKeyMs: ms("easyFirstKeyMs"),
  };
}

// ---- user actions (P2-5.2) ------------------------------------------------------

export const SR_EVENT_TYPES = [
  "reset",
  "bury",
  "suspend",
  "unsuspend",
  "forget-mastery",
] as const;
export type SrEventType = (typeof SR_EVENT_TYPES)[number];
export type SrEvent = {
  id: string;
  /** ISO time */
  at: string;
  type: SrEventType;
  cardId: string;
};

/** Events stored in user.json (anything unreadable is skipped). */
export function readEvents(raw: readonly unknown[] | undefined): SrEvent[] {
  const out: SrEvent[] = [];
  for (const r of raw ?? []) {
    const e = r as Partial<SrEvent>;
    if (
      typeof e?.id === "string" &&
      typeof e.at === "string" &&
      typeof e.cardId === "string" &&
      (SR_EVENT_TYPES as readonly string[]).includes(e.type as string)
    )
      out.push(e as SrEvent);
  }
  return out;
}

// ---- recall attempts and ratings ----------------------------------------------------

/** P2-1.3: another fade style counts as recall when it hides this much */
export const RECALL_STYLE_SHARE = 0.3;

type Rated = Pick<
  AttemptRecord,
  "completed" | "accuracy" | "hints" | "hesitations" | "effectiveChars" | "cpm"
> &
  Partial<Pick<AttemptRecord, "revealed" | "firstKeyMs" | "awayMs">>;
type Kinded = Pick<AttemptRecord, "fadeLevel"> &
  Partial<
    Pick<
      AttemptRecord,
      "mode" | "chunk" | "fadeStyle" | "hiddenShare" | "cloze"
    >
  >;

/** A recall attempt (P2-5.1): the whole snippet, from memory. */
export function isRecallAttempt(a: Kinded): boolean {
  const m = modeOf(a);
  if (m === "chunk" || m === "symbol-drill" || a.chunk) return false;
  if (m === "cloze")
    return a.cloze?.density === "medium" || a.cloze?.density === "high";
  if ((a.fadeStyle ?? "lines") === "lines") return a.fadeLevel >= 2;
  return (a.hiddenShare ?? 0) >= RECALL_STYLE_SHARE;
}

/** What the rating compares against: your own hesitation and speed. */
export type RatingContext = {
  /** hesitations per 100 characters: your 25th and 75th percentiles */
  hesitationP25: number | null;
  hesitationP75: number | null;
  /** your median CPM for this kind of snippet */
  medianCpm: number | null;
};

const hesitationRate = (a: Rated) =>
  a.effectiveChars > 0 ? (a.hesitations.length / a.effectiveChars) * 100 : 0;

/** P2-5.1's automatic rating; the first rule that matches wins. */
export function rateAttempt(
  a: Rated,
  ctx: RatingContext,
  t: RatingThresholds = DEFAULT_SR.thresholds,
): Grade {
  const hints = a.hints.length;
  const hes = hesitationRate(a);
  if (
    !a.completed ||
    a.revealed ||
    (a.awayMs ?? 0) > AWAY_LOOKUP_MS ||
    a.accuracy < t.againAccuracy ||
    hints >= t.againHints
  )
    return Rating.Again;
  if (
    a.accuracy < t.hardAccuracy ||
    hints >= 1 ||
    (ctx.hesitationP75 !== null && hes > ctx.hesitationP75)
  )
    return Rating.Hard;
  if (
    a.accuracy >= t.easyAccuracy &&
    hints === 0 &&
    (ctx.hesitationP25 === null || hes === 0 || hes < ctx.hesitationP25) &&
    (ctx.medianCpm === null || a.cpm >= ctx.medianCpm)
  )
    return Rating.Easy;
  return Rating.Good;
}

/**
 * Phase 2.5 drill rating rule (D2.5), first match wins: Again for a reveal,
 * any hint, a slow start or a long pause (stuck), or low accuracy; Hard for
 * a slip or a hesitant start; Easy for a perfect, quick, fast recall.
 */
export function rateDrillAttempt(
  a: Rated,
  ctx: RatingContext,
  t: DrillThresholds = DEFAULT_DRILL_THRESHOLDS,
): Grade {
  const firstKey = a.firstKeyMs ?? 0;
  // time away from the window is a pause too (review finding: hesitations
  // skip it, so a lookup in another window went unseen)
  const longest = a.hesitations.reduce(
    (m, h) => Math.max(m, h.ms),
    a.awayMs ?? 0,
  );
  if (
    !a.completed ||
    a.revealed ||
    a.hints.length > 0 ||
    firstKey > t.againFirstKeyMs ||
    longest > t.againHesitationMs ||
    a.accuracy < t.againAccuracy
  )
    return Rating.Again;
  if (a.accuracy < t.hardAccuracy || firstKey > t.hardFirstKeyMs)
    return Rating.Hard;
  if (
    a.accuracy >= 1 &&
    firstKey < t.easyFirstKeyMs &&
    (ctx.medianCpm === null || a.cpm >= ctx.medianCpm)
  )
    return Rating.Easy;
  return Rating.Good;
}

/** D2.5 / P2-2: clean = 98% or better, no hints. */
export const CLEAN_RECALL_ACCURACY = 0.98;

/** D2.5: a clean recall (98%+, no hints, no reveal, from memory) puts a recall-first unit in review. */
export function isCleanRecall(
  a: Pick<AttemptRecord, "completed" | "accuracy" | "hints" | "fadeLevel"> &
    Partial<
      Pick<
        AttemptRecord,
        | "revealed"
        | "awayMs"
        | "mode"
        | "chunk"
        | "fadeStyle"
        | "hiddenShare"
        | "cloze"
      >
    >,
): boolean {
  return (
    a.completed &&
    a.accuracy >= CLEAN_RECALL_ACCURACY &&
    a.hints.length === 0 &&
    !a.revealed &&
    (a.awayMs ?? 0) <= AWAY_LOOKUP_MS &&
    isRecallAttempt(a) &&
    modeOf(a) !== "cloze"
  );
}

function quantile(sorted: readonly number[], q: number): number | null {
  if (sorted.length === 0) return null;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (pos - lo);
}

/** Rating contexts from the whole history (completed whole-snippet attempts), per kind for speed. */
export function ratingContexts(
  history: readonly (AttemptRecord & { kind?: string })[],
  kindOf: (snippetId: string) => string | undefined,
): (snippetId: string) => RatingContext {
  const whole = history.filter((a) => a.completed && isWholeAttempt(a));
  const hes = whole.map(hesitationRate).sort((x, y) => x - y);
  // too few attempts to know your habits: those rules don't apply yet
  const enough = hes.length >= 4;
  const p25 = enough ? quantile(hes, 0.25) : null;
  const p75 = enough ? quantile(hes, 0.75) : null;
  const byKind = new Map<string, number[]>();
  for (const a of whole) {
    const k = kindOf(a.snippetId) ?? "?";
    if (!countsForMedian(a, k)) continue;
    const list = byKind.get(k) ?? [];
    list.push(a.cpm);
    byKind.set(k, list);
  }
  const medians = new Map(
    [...byKind].map(([k, v]) => [
      k,
      v.length >= 3
        ? quantile(
            [...v].sort((x, y) => x - y),
            0.5,
          )
        : null,
    ]),
  );
  return (id) => ({
    hesitationP25: p25,
    hesitationP75: p75,
    medianCpm: medians.get(kindOf(id) ?? "?") ?? null,
  });
}

/**
 * D2.5 (review finding): "your median for drills" is your speed recalling
 * them; copying one at fade 0 or typing it after a reveal is faster and
 * would make Easy harder to earn.
 */
function countsForMedian(
  a: Kinded & Partial<Pick<AttemptRecord, "revealed">>,
  kind: string,
): boolean {
  return kind !== "drill" || (isRecallAttempt(a) && !a.revealed);
}

/** Inserts x into an ascending array (binary search). */
function insertSorted(xs: number[], x: number): void {
  let lo = 0;
  let hi = xs.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (xs[mid]! <= x) lo = mid + 1;
    else hi = mid;
  }
  xs.splice(lo, 0, x);
}

/**
 * The rating context of every attempt from the attempts finished before it
 * only, so a review keeps its rating (and the card its dates) whatever you
 * practise later (review finding on DECISIONS #168).
 */
export function causalRatingContexts(
  history: readonly (AttemptRecord & { kind?: string })[],
  kindOf: (snippetId: string) => string | undefined,
): Map<string, RatingContext> {
  const ordered = [...history].sort((a, b) =>
    a.finishedAt.localeCompare(b.finishedAt),
  );
  const hes: number[] = [];
  const cpmByKind = new Map<string, number[]>();
  const out = new Map<string, RatingContext>();
  for (const a of ordered) {
    const kind = kindOf(a.snippetId) ?? "?";
    const cpms = cpmByKind.get(kind) ?? [];
    const enough = hes.length >= 4;
    out.set(a.id, {
      hesitationP25: enough ? quantile(hes, 0.25) : null,
      hesitationP75: enough ? quantile(hes, 0.75) : null,
      medianCpm: cpms.length >= 3 ? quantile(cpms, 0.5) : null,
    });
    if (a.completed && isWholeAttempt(a)) {
      insertSorted(hes, hesitationRate(a));
      if (countsForMedian(a, kind)) {
        insertSorted(cpms, a.cpm);
        cpmByKind.set(kind, cpms);
      }
    }
  }
  return out;
}

// ---- the replay ----------------------------------------------------------------------

export type CardState = "new" | "learning" | "review" | "suspended" | "buried";

export type ReviewLogEntry = {
  at: string;
  attemptId: string;
  /** 1 Again, 2 Hard, 3 Good, 4 Easy; null = practice (not a review) */
  rating: Grade | null;
  /** days to the next review after this one */
  scheduledDays: number | null;
  /** concept cards (question track): the question answered and its type */
  questionId?: string;
  qtype?: string;
};

export type CardBase = {
  id: string;
  /** state before bury/suspend are applied */
  phase: "new" | "learning" | "review";
  fsrs: Card | null;
  masteredAt: string | null;
  firstPractisedAt: string | null;
  /**
   * the first whole-snippet attempt (a normal session): what uses up a new
   * card from the daily budget; sprints, drills, chunks and cloze don't
   */
  introducedAt: string | null;
  lastPractisedAt: string | null;
  suspended: boolean;
  /** buried until this time (ms) */
  buriedUntil: number | null;
  log: ReviewLogEntry[];
  /** Phase 2.5: a syntax drill (its own new-card budget and rating rule) */
  drill?: boolean;
};

/** What the replay needs to know about a unit beyond its attempts. */
export type ReplayUnit = {
  id: string;
  kind: string;
  /** recall-first (D2.5): enters review at its first clean recall */
  recall?: boolean;
};

export type DerivedCard = CardBase & {
  state: CardState;
  /** ms, review cards only */
  due: number | null;
  stability: number | null;
  difficulty: number | null;
  /** 0..1 now, review cards only */
  retrievability: number | null;
  lapses: number;
  reps: number;
};

/** Local calendar day of a time, "YYYY-MM-DD". */
export function localDay(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Start of the next local day after `ms`. */
export function nextDayStart(ms: number): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
}

export function scheduler(s: SrSettings) {
  return fsrs(
    generatorParameters({
      request_retention: s.retention,
      maximum_interval: s.maxIntervalDays,
      // cards reach FSRS already learned (mastered): no short-term steps,
      // and no fuzz, so a replay is exact
      enable_short_term: false,
      enable_fuzz: false,
    }),
  );
}

type Replayable = AttemptRecord;

/**
 * Replays one unit's attempts (oldest first) and its events into a card,
 * without the time-dependent parts (due-ness, retrievability, burying).
 */
export function replayCard(
  id: string,
  attempts: readonly Replayable[],
  events: readonly SrEvent[],
  settings: SrSettings,
  /** one context for every attempt, or each attempt's own (causal) */
  ctx: RatingContext | ((a: Replayable) => RatingContext),
  mastery: MasteryOptions = DEFAULT_MASTERY,
  f = scheduler(settings),
  unit: { recall?: boolean; drill?: boolean } = {},
): CardBase {
  const ctxFor = typeof ctx === "function" ? ctx : () => ctx;
  const rate = (a: Replayable) =>
    modeOf(a) === "solve"
      ? rateSolve(solveOf(a), settings.solve)
      : unit.drill
        ? rateDrillAttempt(a, ctxFor(a), settings.drillThresholds)
        : rateAttempt(a, ctxFor(a), settings.thresholds);
  const timeline: (
    | { t: number; kind: "attempt"; a: Replayable }
    | { t: number; kind: "event"; e: SrEvent }
  )[] = [
    ...attempts
      .filter((a) => modeOf(a) !== "symbol-drill")
      .map((a) => ({
        t: Date.parse(a.finishedAt),
        kind: "attempt" as const,
        a,
      })),
    ...events
      .filter((e) => e.cardId === id)
      .map((e) => ({ t: Date.parse(e.at), kind: "event" as const, e })),
  ].sort((x, y) => x.t - y.t || (x.kind === "event" ? 1 : -1));

  let card: Card | null = null;
  let phase: CardBase["phase"] = "new";
  let masteredAt: string | null = null;
  let suspended = false;
  let buriedUntil: number | null = null;
  let firstPractisedAt: string | null = null;
  let introducedAt: string | null = null;
  let lastPractisedAt: string | null = null;
  let ladder: Replayable[] = [];
  let reviewDay: string | null = null;
  let log: ReviewLogEntry[] = [];

  const review = (a: Replayable, t: number) => {
    const grade = rate(a);
    const r = f.next(card ?? createEmptyCard(new Date(t)), new Date(t), grade);
    card = r.card;
    reviewDay = localDay(t);
    log.push({
      at: a.finishedAt,
      attemptId: a.id,
      rating: grade,
      scheduledDays: r.card.scheduled_days,
    });
  };

  for (const item of timeline) {
    if (item.kind === "event") {
      const e = item.e;
      if (e.type === "suspend") suspended = true;
      else if (e.type === "unsuspend") suspended = false;
      else if (e.type === "bury") buriedUntil = nextDayStart(item.t);
      else if (e.type === "reset" || e.type === "forget-mastery") {
        // back to new: the review history starts over; forgetting the
        // mastery also starts the lines ladder over
        card = null;
        phase = "new";
        masteredAt = null;
        reviewDay = null;
        log = [];
        if (e.type === "forget-mastery") ladder = [];
      }
      continue;
    }
    const a = item.a;
    firstPractisedAt ??= a.finishedAt;
    if (modeOf(a) === "normal" && !a.chunk) introducedAt ??= a.finishedAt;
    lastPractisedAt = a.finishedAt;
    if (phase === "new") phase = "learning";
    if (countsForMastery(a)) ladder.push(a);
    if (phase === "learning") {
      // only a recall attempt that counts for mastery puts the card in review
      // (after a reset the ladder is still mastered: a chunk, a cloze or a
      // copy-typed attempt must not bring it back; review finding). A
      // recall-first unit (D2.5) skips the ladder: its first clean recall.
      // S5: tests passed from blank, no hint, no reveal: recalled
      const solved =
        modeOf(a) === "solve" &&
        rateSolve(solveOf(a), settings.solve) !== Rating.Again;
      const enters = solved
        ? true
        : unit.recall
          ? countsForMastery(a) && isCleanRecall(a)
          : countsForMastery(a) &&
            isRecallAttempt(a) &&
            masteredLevel(ladder, mastery) >= 2;
      if (enters) {
        // P2-5.1: the card enters FSRS, first review at the mastery moment
        phase = "review";
        masteredAt = a.finishedAt;
        review(a, item.t);
      }
      continue;
    }
    if (!isRecallAttempt(a)) continue;
    if (settings.firstReviewOfDayOnly && reviewDay === localDay(item.t)) {
      log.push({
        at: a.finishedAt,
        attemptId: a.id,
        rating: null,
        scheduledDays: null,
      });
      continue;
    }
    review(a, item.t);
  }
  return {
    id,
    phase,
    fsrs: card,
    masteredAt,
    firstPractisedAt,
    introducedAt,
    lastPractisedAt,
    suspended,
    buriedUntil,
    log,
    ...(unit.drill ? { drill: true } : {}),
  };
}

/** The time-dependent view of a replayed card. */
export function cardAt(
  base: CardBase,
  now: number,
  f: ReturnType<typeof scheduler>,
): DerivedCard {
  const c = base.fsrs;
  const buried = base.buriedUntil !== null && now < base.buriedUntil;
  const state: CardState = base.suspended
    ? "suspended"
    : buried
      ? "buried"
      : base.phase;
  return {
    ...base,
    state,
    due: c && base.phase === "review" ? c.due.getTime() : null,
    stability: c ? c.stability : null,
    difficulty: c ? c.difficulty : null,
    retrievability:
      c && base.phase === "review"
        ? f.get_retrievability(c, new Date(now), false)
        : null,
    lapses: c ? c.lapses : 0,
    reps: c ? c.reps : 0,
  };
}

/**
 * `deriveCards(history, userEvents, settings, now) → Map<id, Card>` (P2-5.1):
 * one card per unit id (every id given, practised or not).
 */
export function deriveCards(
  history: readonly Replayable[],
  events: readonly SrEvent[],
  settings: SrSettings,
  now: number,
  units: readonly ReplayUnit[],
  mastery: MasteryOptions = DEFAULT_MASTERY,
): Map<string, DerivedCard> {
  return cardsAt(
    replayAll(history, events, settings, units, mastery),
    now,
    settings,
  );
}

/** The replay part of deriveCards (doesn't depend on the clock: memoise it). */
export function replayAll(
  history: readonly Replayable[],
  events: readonly SrEvent[],
  settings: SrSettings,
  units: readonly ReplayUnit[],
  mastery: MasteryOptions = DEFAULT_MASTERY,
): Map<string, CardBase> {
  const kinds = new Map(units.map((u) => [u.id, u.kind]));
  const contexts = causalRatingContexts(
    history as readonly AttemptRecord[],
    (id) => kinds.get(id),
  );
  const none: RatingContext = {
    hesitationP25: null,
    hesitationP75: null,
    medianCpm: null,
  };
  const ctxOf = (a: Replayable) => contexts.get(a.id) ?? none;
  const byId = new Map<string, Replayable[]>();
  for (const a of history) {
    const list = byId.get(a.snippetId);
    if (list) list.push(a);
    else byId.set(a.snippetId, [a]);
  }
  const f = scheduler(settings);
  const out = new Map<string, CardBase>();
  for (const u of units) {
    const list = (byId.get(u.id) ?? []).sort((a, b) =>
      a.finishedAt.localeCompare(b.finishedAt),
    );
    out.set(
      u.id,
      replayCard(u.id, list, events, settings, ctxOf, mastery, f, {
        recall: u.recall === true,
        drill: u.kind === "drill",
      }),
    );
  }
  return out;
}

export function cardsAt(
  bases: ReadonlyMap<string, CardBase>,
  now: number,
  settings: SrSettings,
): Map<string, DerivedCard> {
  const f = scheduler(settings);
  const out = new Map<string, DerivedCard>();
  for (const [id, b] of bases) out.set(id, cardAt(b, now, f));
  return out;
}

// ---- today (P2-5.4) and stats (P2-5.3) -----------------------------------------------------

export function isDue(c: DerivedCard, now: number, s: SrSettings): boolean {
  return (
    c.state === "review" &&
    c.due !== null &&
    c.due <= now + s.learnAheadMin * 60_000
  );
}

/** Learning cards whose next auto-fade step is waiting (not practised yet today). */
export function learningReady(c: DerivedCard, now: number): boolean {
  return (
    c.state === "learning" &&
    c.lastPractisedAt !== null &&
    localDay(Date.parse(c.lastPractisedAt)) !== localDay(now)
  );
}

export type Today = {
  due: string[];
  learning: string[];
  /** new cards left today (drills have their own budget) */
  newLeft: number;
  /** Phase 2.5: new drills left today (absent: the whole daily budget) */
  newDrillsLeft?: number;
  reviewsLeft: number;
  /** next due time after now (ms), when nothing is due */
  nextDue: number | null;
};

export function today(
  cards: ReadonlyMap<string, DerivedCard>,
  now: number,
  s: SrSettings,
): Today {
  const day = localDay(now);
  const all = [...cards.values()];
  const introducedToday = all.filter(
    (c) => c.introducedAt && localDay(Date.parse(c.introducedAt)) === day,
  );
  const startedToday = introducedToday.filter((c) => !c.drill).length;
  const drillsToday = introducedToday.length - startedToday;
  const reviewedToday = all.reduce(
    (n, c) =>
      n +
      c.log.filter(
        (l) => l.rating !== null && localDay(Date.parse(l.at)) === day,
      ).length,
    0,
  );
  const reviewsLeft = Math.max(0, s.reviewsPerDay - reviewedToday);
  const due = all
    .filter((c) => isDue(c, now, s))
    .sort(
      (a, b) =>
        a.due! - b.due! || (a.retrievability ?? 1) - (b.retrievability ?? 1),
    )
    .slice(0, reviewsLeft)
    .map((c) => c.id);
  const later = all
    .filter((c) => c.state === "review" && c.due !== null && c.due > now)
    .map((c) => c.due!);
  return {
    due,
    learning: all.filter((c) => learningReady(c, now)).map((c) => c.id),
    newLeft: Math.max(0, s.newPerDay - startedToday),
    newDrillsLeft: Math.max(0, s.newDrillsPerDay - drillsToday),
    reviewsLeft,
    nextDue: later.length ? Math.min(...later) : null,
  };
}

/** Reviews due per day over the next `days` days (index 0 = today, incl. overdue). */
export function forecast(
  cards: ReadonlyMap<string, DerivedCard>,
  now: number,
  days = 30,
): number[] {
  const out = new Array<number>(days).fill(0);
  const start = new Date(now);
  const day0 = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate(),
  ).getTime();
  for (const c of cards.values()) {
    if (c.state !== "review" || c.due === null) continue;
    const i = Math.max(0, Math.floor((c.due - day0) / 86_400_000));
    if (i < days) out[i]!++;
  }
  return out;
}

/** True retention: share of reviews not rated Again, over the last `days` (null = all). */
export function trueRetention(
  cards: ReadonlyMap<string, DerivedCard>,
  now: number,
  days: number | null,
): { reviews: number; retention: number | null } {
  let reviews = 0;
  let passed = 0;
  for (const c of cards.values()) {
    for (const l of c.log) {
      if (l.rating === null) continue;
      if (days !== null && now - Date.parse(l.at) > days * 86_400_000) continue;
      reviews++;
      if (l.rating !== Rating.Again) passed++;
    }
  }
  return { reviews, retention: reviews ? passed / reviews : null };
}

export function stateCounts(
  cards: ReadonlyMap<string, DerivedCard>,
): Record<CardState, number> {
  const out: Record<CardState, number> = {
    new: 0,
    learning: 0,
    review: 0,
    suspended: 0,
    buried: 0,
  };
  for (const c of cards.values()) out[c.state]++;
  return out;
}

/** P2-5.1: "review fade" — lines 2, lines 3, or a random recall style. */
export function reviewFadeFor(
  s: SrSettings,
  seed: number,
): {
  style: "lines" | "identifiers" | "first-letters" | "blocks";
  level: 2 | 3;
} {
  if (s.reviewFade === "2") return { style: "lines", level: 2 };
  if (s.reviewFade === "3") return { style: "lines", level: 3 };
  const options = [
    { style: "lines", level: 3 },
    { style: "identifiers", level: 3 },
    { style: "first-letters", level: 3 },
    { style: "blocks", level: 3 },
  ] as const;
  return options[Math.abs(seed) % options.length]!;
}
