/**
 * Which questions a question session asks (S3, S7), pure and seeded: due
 * concepts first (a review: one question picked by `pickQuestion`), then
 * concepts being learned, then new concepts (the learning flow: notes and a
 * worked example, a recognition question, a production question) up to the
 * day's new-concept budget, then (with no state filter) review concepts
 * that are weakest. Every source filter applies to concepts; the type
 * filter to the questions asked.
 */
import type {
  PublicConcept,
  PublicQuestion,
  QuestionType,
} from "../content/question-types.ts";
import type { QuestionAttempt } from "../data/question-schema.ts";
import {
  learningNeeds,
  pickQuestion,
  type ConceptCardBase,
} from "./concepts.ts";
import { isDue, localDay, type DerivedCard, type SrSettings } from "./srs.ts";

export const CONCEPT_STATES = ["new", "learning", "review", "due"] as const;
export type ConceptStateFilter = (typeof CONCEPT_STATES)[number];

/** S7: a question session's source (URL keys q*; recipe step `questions`). */
export type QuestionSource = {
  topics?: string[];
  types?: QuestionType[];
  states?: ConceptStateFilter[];
  tags?: string[];
  difficulty?: ("easy" | "medium" | "hard")[];
  /** exactly these concepts */
  concepts?: string[];
  /** exactly these questions, in order */
  questions?: string[];
  /** concepts where you recently picked a wrong option */
  misconceptions?: boolean;
  /** leave new concepts out */
  noNew?: boolean;
};

export type AskPhase = "recognition" | "production" | "review" | "practice";

export type SessionItem =
  | { kind: "intro"; conceptId: string }
  | {
      kind: "ask";
      conceptId: string;
      questionId: string;
      phase: "recognition" | "production" | "review" | "practice";
    };

export type ConceptCard = DerivedCard &
  Partial<Pick<ConceptCardBase, "recognitionOk" | "productionOk">>;

/** Concepts with a wrong option picked in the last `days` days. */
export function misconceptionConcepts(
  attempts: readonly QuestionAttempt[],
  now: number,
  days = 14,
): Set<string> {
  const out = new Set<string>();
  for (const a of attempts) {
    if (a.kind !== "answer" || !a.wrongOptions?.length) continue;
    if (now - Date.parse(a.finishedAt) > days * 86_400_000) continue;
    out.add(a.conceptId);
  }
  return out;
}

export function conceptMatches(
  c: PublicConcept,
  card: ConceptCard | undefined,
  src: QuestionSource,
  ctx: { now: number; sr: SrSettings; misconceptions: ReadonlySet<string> },
): boolean {
  if (src.concepts?.length && !src.concepts.includes(c.id)) return false;
  if (src.topics?.length && !src.topics.includes(c.topic)) return false;
  if (src.tags?.length && !src.tags.some((t) => c.tags.includes(t)))
    return false;
  if (src.difficulty?.length && !src.difficulty.includes(c.difficulty))
    return false;
  if (
    src.types?.length &&
    !c.questions.some((q) => src.types!.includes(q.type))
  )
    return false;
  if (src.misconceptions && !ctx.misconceptions.has(c.id)) return false;
  if (src.states?.length) {
    const state = card?.state ?? "new";
    const ok = src.states.some((s) =>
      s === "due" ? !!card && isDue(card, ctx.now, ctx.sr) : s === state,
    );
    if (!ok) return false;
  }
  return true;
}

export type PlanInput = {
  concepts: readonly PublicConcept[];
  cards: ReadonlyMap<string, ConceptCard>;
  src: QuestionSource;
  /** concepts in the session (count) */
  size: number;
  now: number;
  sr: SrSettings;
  weights: Record<QuestionType, number>;
  /** new concepts still allowed today */
  newLeft: number;
  seed: number;
  attempts: readonly QuestionAttempt[];
};

function hash(s: string, seed: number): number {
  let h = seed | 0;
  for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
  return Math.abs(h);
}

/** The learning flow's steps still needed for a concept (S3). */
export function learningItems(
  c: PublicConcept,
  card: ConceptCard | undefined,
  input: Pick<PlanInput, "weights" | "seed" | "src">,
): SessionItem[] {
  const needs = learningNeeds(c);
  const items: SessionItem[] = [];
  const isNew = !card || card.state === "new" || card.phase === "new";
  if (isNew) items.push({ kind: "intro", conceptId: c.id });
  const recent = card?.log ?? [];
  const pick = (types: readonly QuestionType[], salt: string) =>
    pickQuestion(c.questions, {
      recent,
      weights: input.weights,
      types,
      seed: hash(c.id + salt, input.seed),
    });
  if (needs.recognition.length && !card?.recognitionOk) {
    const q = pick(needs.recognition, "r");
    if (q)
      items.push({
        kind: "ask",
        conceptId: c.id,
        questionId: q.id,
        phase: "recognition",
      });
  }
  if (needs.production.length && !card?.productionOk) {
    const q = pick(needs.production, "p");
    if (q)
      items.push({
        kind: "ask",
        conceptId: c.id,
        questionId: q.id,
        phase: "production",
      });
  }
  return items;
}

/** Plans a question session: the items in order. */
export function planQuestionSession(input: PlanInput): SessionItem[] {
  const { concepts, cards, src, now, sr } = input;
  const byQuestion = new Map<string, { c: PublicConcept; q: PublicQuestion }>();
  for (const c of concepts)
    for (const q of c.questions) byQuestion.set(q.id, { c, q });
  // exactly these questions, in order (tests, "practise this question")
  if (src.questions?.length) {
    return src.questions.flatMap((id) => {
      const hit = byQuestion.get(id);
      if (!hit) return [];
      const card = cards.get(hit.c.id);
      return [
        {
          kind: "ask" as const,
          conceptId: hit.c.id,
          questionId: id,
          phase: phaseFor(card, hit.q.type),
        },
      ];
    });
  }
  const ctx = {
    now,
    sr,
    misconceptions: misconceptionConcepts(input.attempts, now),
  };
  const pool = concepts.filter((c) =>
    conceptMatches(c, cards.get(c.id), src, ctx),
  );
  const typed = src.types?.length ? src.types : undefined;
  const due = pool
    .filter((c) => {
      const card = cards.get(c.id);
      return !!card && isDue(card, now, sr);
    })
    .sort((a, b) => (cards.get(a.id)!.due ?? 0) - (cards.get(b.id)!.due ?? 0));
  const learning = pool
    .filter((c) => cards.get(c.id)?.state === "learning")
    .sort((a, b) =>
      (cards.get(a.id)!.firstPractisedAt ?? "").localeCompare(
        cards.get(b.id)!.firstPractisedAt ?? "",
      ),
    );
  const fresh = src.noNew
    ? []
    : pool.filter((c) => (cards.get(c.id)?.state ?? "new") === "new");
  const rest = pool
    .filter((c) => {
      const card = cards.get(c.id);
      return card?.state === "review" && !isDue(card, now, sr);
    })
    .sort(
      (a, b) =>
        (cards.get(a.id)!.retrievability ?? 1) -
        (cards.get(b.id)!.retrievability ?? 1),
    );

  const items: SessionItem[] = [];
  let count = 0;
  const review = (c: PublicConcept, phase: "review" | "practice") => {
    const card = cards.get(c.id);
    const q = pickQuestion(c.questions, {
      recent: card?.log ?? [],
      weights: input.weights,
      ...(typed ? { types: typed } : {}),
      seed: hash(c.id, input.seed),
    });
    if (!q) return;
    items.push({ kind: "ask", conceptId: c.id, questionId: q.id, phase });
    count++;
  };
  for (const c of due) if (count < input.size) review(c, "review");
  const learn = (c: PublicConcept) => {
    if (count >= input.size) return;
    const card = cards.get(c.id);
    if (typed) {
      // a type quick pick asks that type even on concepts being learned
      const q = pickQuestion(c.questions, {
        recent: card?.log ?? [],
        weights: input.weights,
        types: typed,
        seed: hash(c.id, input.seed),
      });
      if (q) {
        items.push({
          kind: "ask",
          conceptId: c.id,
          questionId: q.id,
          phase: phaseFor(card, q.type),
        });
        count++;
      }
      return;
    }
    const steps = learningItems(c, card, input);
    if (steps.length) {
      items.push(...steps);
      count++;
    }
  };
  for (const c of learning) learn(c);
  let newLeft = input.newLeft;
  for (const c of fresh) {
    if (newLeft <= 0 || count >= input.size) break;
    learn(c);
    newLeft--;
  }
  // a state filter keeps the weakest reviews only when it asks for reviews
  const stateFiltered = !!src.states?.length && !src.states.includes("review");
  if (!stateFiltered)
    for (const c of rest) if (count < input.size) review(c, "practice");
  return items;
}

function phaseFor(card: ConceptCard | undefined, type: QuestionType): AskPhase {
  if (
    card?.state === "review" ||
    card?.state === "buried" ||
    card?.state === "suspended"
  )
    return card.phase === "review" ? "review" : "practice";
  return ["write", "fill", "fix", "parsons"].includes(type)
    ? "production"
    : "recognition";
}

/** Today for concepts (S7 Today panel). */
export function conceptToday(
  cards: ReadonlyMap<string, ConceptCard>,
  now: number,
  sr: SrSettings,
  newPerDay: number,
): {
  due: string[];
  learning: string[];
  newLeft: number;
  newAvailable: number;
  nextDue: number | null;
} {
  const day = localDay(now);
  const all = [...cards.values()];
  const introducedToday = all.filter(
    (c) => c.introducedAt && localDay(Date.parse(c.introducedAt)) === day,
  ).length;
  const later = all
    .filter((c) => c.state === "review" && c.due !== null && c.due > now)
    .map((c) => c.due!);
  return {
    due: all
      .filter((c) => isDue(c, now, sr))
      .sort((a, b) => a.due! - b.due!)
      .map((c) => c.id),
    learning: all.filter((c) => c.state === "learning").map((c) => c.id),
    newLeft: Math.max(0, newPerDay - introducedToday),
    newAvailable: all.filter((c) => c.state === "new").length,
    nextDue: later.length ? Math.min(...later) : null,
  };
}
