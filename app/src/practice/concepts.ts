/**
 * Concept cards (question track S3): the spaced-repetition card is the
 * concept, not the question. Like the typing cards (srs.ts) a concept card is
 * never stored: it is replayed from the question attempts (plus old drill
 * attempts mapped through content/questions/_migration.yaml, and the card
 * events in user.json `srEvents` with card id `concept:<id>`), by pure,
 * deterministic functions, with FSRS doing the scheduling. The result is an
 * ordinary `DerivedCard`, so today / forecast / retention / state counts from
 * srs.ts work on concept cards too.
 *
 * - new: never answered;
 * - learning: answered, not yet in review. It enters review when a
 *   recognition question (choice, predict, pattern) and a production
 *   question (write, fill, fix, parsons) were both answered right on the
 *   first submission with no hint or reveal; the first review is that moment;
 * - review: every answer after that is a review (the first of a day only, by
 *   default), rated by `rateQuestionAttempt`.
 */
import { createEmptyCard, Rating, type Card, type Grade } from "ts-fsrs";
import {
  PRODUCTION_TYPES,
  RECOGNITION_TYPES,
  QUESTION_TYPES,
  type QuestionType,
} from "../content/question-types.ts";
import type { AttemptRecord } from "../data/schema.ts";
import type { QuestionAttempt } from "../data/question-schema.ts";
import { prng } from "../engine/fade.ts";
import {
  isCleanRecall,
  localDay,
  nextDayStart,
  rateDrillAttempt,
  rateSolve,
  scheduler,
  DEFAULT_DRILL_THRESHOLDS,
  type CardBase,
  type DrillThresholds,
  type ReviewLogEntry,
  type SrEvent,
  type SrSettings,
} from "./srs.ts";

// ---- settings ------------------------------------------------------------------------

export type TypeThresholds = { fastMs: number; slowMs: number };

export type QuestionSettings = {
  /** S7: new concepts a day */
  newConceptsPerDay: number;
  /** S3: weight of each type when a review picks a question (production 2× by default) */
  typeWeights: Record<QuestionType, number>;
  /** S3: Easy under fastMs, Hard over slowMs (time to submit) */
  thresholds: Record<QuestionType, TypeThresholds>;
  /** S2.3: go to the next question after a correct answer */
  autoAdvance: boolean;
  /** S5: solve from blank, Hard over slowMs, Easy under fastMs */
  solve: TypeThresholds;
};

export const DEFAULT_THRESHOLDS: Record<QuestionType, TypeThresholds> = {
  choice: { fastMs: 8_000, slowMs: 30_000 },
  pattern: { fastMs: 10_000, slowMs: 40_000 },
  predict: { fastMs: 10_000, slowMs: 45_000 },
  trace: { fastMs: 15_000, slowMs: 60_000 },
  complexity: { fastMs: 10_000, slowMs: 40_000 },
  fill: { fastMs: 20_000, slowMs: 75_000 },
  parsons: { fastMs: 25_000, slowMs: 90_000 },
  fix: { fastMs: 30_000, slowMs: 150_000 },
  write: { fastMs: 30_000, slowMs: 150_000 },
};

export const DEFAULT_QUESTIONS: QuestionSettings = {
  newConceptsPerDay: 8,
  typeWeights: Object.fromEntries(
    QUESTION_TYPES.map((t) => [t, PRODUCTION_TYPES.includes(t) ? 2 : 1]),
  ) as Record<QuestionType, number>,
  thresholds: DEFAULT_THRESHOLDS,
  autoAdvance: false,
  solve: { fastMs: 5 * 60_000, slowMs: 20 * 60_000 },
};

export const QUESTIONS_KEY = "questions";

const num = (v: unknown, lo: number, hi: number, d: number) =>
  typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? v : d;

/** settings.questions in user.json, repaired field by field. */
export function questionSettings(
  settings: Record<string, unknown>,
): QuestionSettings {
  const raw = (settings[QUESTIONS_KEY] ?? {}) as Record<string, unknown>;
  const w = (raw["typeWeights"] ?? {}) as Record<string, unknown>;
  const t = (raw["thresholds"] ?? {}) as Record<
    string,
    Record<string, unknown> | undefined
  >;
  const s = (raw["solve"] ?? {}) as Record<string, unknown>;
  const d = DEFAULT_QUESTIONS;
  return {
    newConceptsPerDay: Math.round(
      num(raw["newConceptsPerDay"], 0, 200, d.newConceptsPerDay),
    ),
    typeWeights: Object.fromEntries(
      QUESTION_TYPES.map((k) => [k, num(w[k], 0, 10, d.typeWeights[k])]),
    ) as Record<QuestionType, number>,
    thresholds: Object.fromEntries(
      QUESTION_TYPES.map((k) => {
        const fast = num(
          t[k]?.["fastMs"],
          0,
          3_600_000,
          d.thresholds[k].fastMs,
        );
        const slow = num(
          t[k]?.["slowMs"],
          0,
          3_600_000,
          d.thresholds[k].slowMs,
        );
        return [
          k,
          { fastMs: Math.min(fast, slow), slowMs: Math.max(fast, slow) },
        ];
      }),
    ) as Record<QuestionType, TypeThresholds>,
    autoAdvance: raw["autoAdvance"] === true,
    solve: {
      fastMs: num(s["fastMs"], 0, 7_200_000, d.solve.fastMs),
      slowMs: num(s["slowMs"], 0, 7_200_000, d.solve.slowMs),
    },
  };
}

// ---- ratings (S3) ----------------------------------------------------------------------------

type Rated = Pick<
  QuestionAttempt,
  "ok" | "hints" | "revealed" | "submitMs" | "type"
>;

/**
 * S3, on the first submission: Again when wrong or a hint / reveal was used;
 * Hard when slower than the type's slow threshold; Easy when faster than its
 * fast threshold (for code types, the first submission is the first run, so
 * "no edits after the first run" holds by construction); Good otherwise. A
 * multi-select answer with any mistake is wrong.
 */
export function rateQuestionAttempt(
  a: Rated,
  t: Record<QuestionType, TypeThresholds> = DEFAULT_THRESHOLDS,
): Grade {
  if (!a.ok || a.hints > 0 || a.revealed) return Rating.Again;
  const th = t[a.type];
  if (a.submitMs > th.slowMs) return Rating.Hard;
  if (a.submitMs < th.fastMs) return Rating.Easy;
  return Rating.Good;
}

/** S5: a solution from blank (mode "solve") on its snippet's typing card (srs.ts owns the rule). */
export function rateSolveAttempt(
  a: { ok: boolean; hints: number; submitMs: number },
  t: TypeThresholds = DEFAULT_QUESTIONS.solve,
): Grade {
  return rateSolve(a, t);
}

// ---- what the replay reads -------------------------------------------------------------------

/** A concept as the replay sees it: its questions' ids and types. */
export type ConceptUnit = {
  id: string;
  questions: readonly { id: string; type: QuestionType }[];
};

/** One answer on a concept, from either track. */
export type ConceptAnswer = {
  id: string;
  at: string;
  conceptId: string;
  questionId: string;
  type: QuestionType;
  /** answer: graded; typed: the standard answer typed (practice) */
  kind: "answer" | "typed";
  /** right on the first submission, no hint, no reveal */
  clean: boolean;
  rating: Grade;
  /** an old drill attempt mapped through the migration table */
  migrated?: boolean;
};

export const CONCEPT_CARD_PREFIX = "concept:";
export const conceptCardId = (conceptId: string) =>
  `${CONCEPT_CARD_PREFIX}${conceptId}`;

/** Question attempts as replay input. */
export function answersFromQuestions(
  attempts: readonly QuestionAttempt[],
  t: Record<QuestionType, TypeThresholds> = DEFAULT_THRESHOLDS,
): ConceptAnswer[] {
  return attempts.map((a) => ({
    id: a.id,
    at: a.finishedAt,
    conceptId: a.conceptId,
    questionId: a.questionId,
    type: a.type,
    kind: a.kind,
    clean: a.kind === "answer" && a.ok && a.hints === 0 && !a.revealed,
    rating: a.kind === "answer" ? rateQuestionAttempt(a, t) : Rating.Again,
  }));
}

const NEUTRAL = { hesitationP25: null, hesitationP75: null, medianCpm: null };

/**
 * S6: old drill attempts count towards the new concept cards. A drill
 * attempt maps to the question its drill became; it is right when it was a
 * clean recall, and keeps the drill rule's rating (without the comparison
 * with your median drill speed, which has no meaning for a concept).
 */
export function answersFromDrills(
  history: readonly AttemptRecord[],
  migration: Readonly<Record<string, string>>,
  questions: ReadonlyMap<string, { conceptId: string; type: QuestionType }>,
  drill: DrillThresholds = DEFAULT_DRILL_THRESHOLDS,
): ConceptAnswer[] {
  const out: ConceptAnswer[] = [];
  for (const a of history) {
    const qid = migration[a.snippetId];
    if (!qid) continue;
    const q = questions.get(qid);
    if (!q) continue;
    out.push({
      id: a.id,
      at: a.finishedAt,
      conceptId: q.conceptId,
      questionId: qid,
      type: q.type,
      kind: "answer",
      clean: isCleanRecall(a),
      rating: rateDrillAttempt(a, NEUTRAL, drill),
      migrated: true,
    });
  }
  return out;
}

/**
 * Every answer on a concept: the question attempts, plus the old drill
 * attempts in history mapped through the migration table (S6). The concept
 * cards replay exactly this.
 */
export function conceptAnswers(
  concepts: readonly ConceptUnit[],
  migration: Readonly<Record<string, string>> | undefined,
  questionAttempts: readonly QuestionAttempt[],
  history: readonly AttemptRecord[],
  thresholds: Record<QuestionType, TypeThresholds> = DEFAULT_THRESHOLDS,
  drill: DrillThresholds = DEFAULT_DRILL_THRESHOLDS,
): ConceptAnswer[] {
  const answers = answersFromQuestions(questionAttempts, thresholds);
  if (!migration) return answers;
  const questions = new Map<
    string,
    { conceptId: string; type: QuestionType }
  >();
  for (const c of concepts)
    for (const q of c.questions)
      questions.set(q.id, { conceptId: c.id, type: q.type });
  return [
    ...answers,
    ...answersFromDrills(history, migration, questions, drill),
  ];
}

// ---- the replay ------------------------------------------------------------------------------

/** Which categories a concept needs before it enters review. */
export function learningNeeds(unit: ConceptUnit): {
  recognition: QuestionType[];
  production: QuestionType[];
} {
  const types = new Set(unit.questions.map((q) => q.type));
  let recognition = RECOGNITION_TYPES.filter((t) => types.has(t));
  // a concept with no choice / predict / pattern: trace and complexity recognise
  if (recognition.length === 0)
    recognition = (["trace", "complexity"] as QuestionType[]).filter((t) =>
      types.has(t),
    );
  const production = PRODUCTION_TYPES.filter((t) => types.has(t));
  return { recognition, production };
}

export type ConceptCardBase = CardBase & {
  /** learning: a recognition / production question answered cleanly */
  recognitionOk: boolean;
  productionOk: boolean;
};

/** Replays one concept's answers (oldest first) and events into a card. */
export function replayConcept(
  unit: ConceptUnit,
  answers: readonly ConceptAnswer[],
  events: readonly SrEvent[],
  settings: SrSettings,
  f = scheduler(settings),
): ConceptCardBase {
  const cardId = conceptCardId(unit.id);
  const needs = learningNeeds(unit);
  const timeline: (
    | { t: number; kind: "answer"; a: ConceptAnswer }
    | { t: number; kind: "event"; e: SrEvent }
  )[] = [
    ...answers.map((a) => ({
      t: Date.parse(a.at),
      kind: "answer" as const,
      a,
    })),
    ...events
      .filter((e) => e.cardId === cardId)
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
  let reviewDay: string | null = null;
  let log: ReviewLogEntry[] = [];
  let recognitionOk = false;
  let productionOk = false;

  const review = (a: ConceptAnswer, t: number) => {
    const r = f.next(
      card ?? createEmptyCard(new Date(t)),
      new Date(t),
      a.rating,
    );
    card = r.card;
    reviewDay = localDay(t);
    log.push({
      at: a.at,
      attemptId: a.id,
      rating: a.rating,
      scheduledDays: r.card.scheduled_days,
      questionId: a.questionId,
      qtype: a.type,
    });
  };
  const practice = (a: ConceptAnswer) =>
    log.push({
      at: a.at,
      attemptId: a.id,
      rating: null,
      scheduledDays: null,
      questionId: a.questionId,
      qtype: a.type,
    });

  for (const item of timeline) {
    if (item.kind === "event") {
      const e = item.e;
      if (e.type === "suspend") suspended = true;
      else if (e.type === "unsuspend") suspended = false;
      else if (e.type === "bury") buriedUntil = nextDayStart(item.t);
      else if (e.type === "reset" || e.type === "forget-mastery") {
        card = null;
        phase = "new";
        masteredAt = null;
        reviewDay = null;
        log = [];
        recognitionOk = false;
        productionOk = false;
      }
      continue;
    }
    const a = item.a;
    firstPractisedAt ??= a.at;
    lastPractisedAt = a.at;
    if (a.kind === "typed") {
      practice(a);
      continue;
    }
    introducedAt ??= a.at;
    if (phase === "new") phase = "learning";
    if (phase === "learning") {
      if (a.clean && needs.recognition.includes(a.type)) recognitionOk = true;
      if (a.clean && needs.production.includes(a.type)) productionOk = true;
      const ready =
        (recognitionOk || needs.recognition.length === 0) &&
        (productionOk || needs.production.length === 0);
      if (ready && a.clean) {
        phase = "review";
        masteredAt = a.at;
        review(a, item.t);
      } else practice(a);
      continue;
    }
    if (settings.firstReviewOfDayOnly && reviewDay === localDay(item.t)) {
      practice(a);
      continue;
    }
    review(a, item.t);
  }
  return {
    id: unit.id,
    phase,
    fsrs: card,
    masteredAt,
    firstPractisedAt,
    introducedAt,
    lastPractisedAt,
    suspended,
    buriedUntil,
    log,
    recognitionOk,
    productionOk,
  };
}

/** Every concept's card (memoise it: it doesn't depend on the clock). */
export function replayConcepts(
  units: readonly ConceptUnit[],
  answers: readonly ConceptAnswer[],
  events: readonly SrEvent[],
  settings: SrSettings,
): Map<string, ConceptCardBase> {
  const by = new Map<string, ConceptAnswer[]>();
  for (const a of answers) {
    const list = by.get(a.conceptId);
    if (list) list.push(a);
    else by.set(a.conceptId, [a]);
  }
  const f = scheduler(settings);
  const out = new Map<string, ConceptCardBase>();
  for (const u of units) {
    const list = (by.get(u.id) ?? []).sort(
      (x, y) => x.at.localeCompare(y.at) || x.id.localeCompare(y.id),
    );
    out.set(u.id, replayConcept(u, list, events, settings, f));
  }
  return out;
}

/** Concept "today" (S7): due, learning, new concepts left. */
export type ConceptToday = {
  due: string[];
  learning: string[];
  newLeft: number;
  nextDue: number | null;
};

// ---- picking a question (S3) ---------------------------------------------------------------

export type PickContext = {
  /** answers on this concept, oldest first (log entries with a question) */
  recent: readonly { questionId?: string; qtype?: string }[];
  weights: Record<QuestionType, number>;
  /** only these types (a session's type filter); empty = any */
  types?: readonly QuestionType[];
  seed: number;
};

/**
 * S3: a question for a review, pure and seeded: not the type nor the
 * question used in the concept's last 2 reviews (relaxed when nothing else
 * is left), weighted by type.
 */
export function pickQuestion<Q extends { id: string; type: QuestionType }>(
  questions: readonly Q[],
  ctx: PickContext,
): Q | null {
  let pool =
    ctx.types && ctx.types.length
      ? questions.filter((q) => ctx.types!.includes(q.type))
      : [...questions];
  if (pool.length === 0) return null;
  const last = ctx.recent.filter((r) => r.questionId).slice(-2);
  const usedTypes = new Set(last.map((r) => r.qtype));
  const usedIds = new Set(last.map((r) => r.questionId));
  const fresh = pool.filter(
    (q) => !usedTypes.has(q.type) && !usedIds.has(q.id),
  );
  if (fresh.length) pool = fresh;
  else {
    const newQ = pool.filter((q) => !usedIds.has(q.id));
    if (newQ.length) pool = newQ;
  }
  const weights = pool.map((q) => Math.max(0, ctx.weights[q.type] ?? 1));
  const total = weights.reduce((s, w) => s + w, 0);
  const rand = prng(ctx.seed);
  if (total <= 0) return pool[Math.floor(rand() * pool.length)]!;
  let x = rand() * total;
  for (let i = 0; i < pool.length; i++) {
    x -= weights[i]!;
    if (x < 0) return pool[i]!;
  }
  return pool[pool.length - 1]!;
}

/** S3: a fresh order for choice options and parsons lines on every show (seeded). */
export function shuffled(n: number, seed: number): number[] {
  const order = Array.from({ length: n }, (_, i) => i);
  const rand = prng(seed);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  // never the authored order when it can be avoided (the answer is often first)
  if (n > 1 && order.every((v, i) => v === i)) order.push(order.shift()!);
  return order;
}
