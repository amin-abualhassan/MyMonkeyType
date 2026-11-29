/**
 * Concept cards in the UI (S3): the replay of question attempts (plus old
 * drill attempts through the migration table) memoised on its inputs; the
 * clock-dependent part is computed when read, like the typing cards.
 */
import { useMemo } from "react";
import { useContent } from "../../content/store.ts";
import type {
  PublicConcept,
  QuestionType,
} from "../../content/question-types.ts";
import { useData } from "../../data/store.ts";
import {
  answersFromDrills,
  answersFromQuestions,
  questionSettings,
  replayConcepts,
  type ConceptCardBase,
  type QuestionSettings,
} from "../../practice/concepts.ts";
import type { ConceptCard } from "../../practice/question-session.ts";
import { cardAt, scheduler } from "../../practice/srs.ts";
import { useSrEvents, useSrSettings } from "../practice/cards.ts";

const NO_CONCEPTS: PublicConcept[] = [];

export function useConcepts(): PublicConcept[] {
  return useContent((s) => s.concepts) ?? NO_CONCEPTS;
}

export function useQuestionSettings(): QuestionSettings {
  const settings = useData((s) => s.user.settings);
  return useMemo(() => questionSettings(settings), [settings]);
}

export type ConceptLookup = {
  bases: ReadonlyMap<string, ConceptCardBase>;
  card: (id: string) => ConceptCard | null;
  /** every concept's card now (reads the clock when called) */
  all: () => Map<string, ConceptCard>;
};

export function useConceptCards(): ConceptLookup {
  const concepts = useConcepts();
  const migration = useContent((s) => s.migration);
  const questionAttempts = useData((s) => s.questionAttempts);
  const history = useData((s) => s.attempts);
  const events = useSrEvents();
  const sr = useSrSettings();
  const qs = useQuestionSettings();
  return useMemo(() => {
    const questions = new Map<
      string,
      { conceptId: string; type: QuestionType }
    >();
    for (const c of concepts)
      for (const q of c.questions)
        questions.set(q.id, { conceptId: c.id, type: q.type });
    const answers = [
      ...answersFromQuestions(questionAttempts, qs.thresholds),
      ...(migration
        ? answersFromDrills(history, migration, questions, sr.drillThresholds)
        : []),
    ];
    const bases = replayConcepts(concepts, answers, events, sr);
    const f = scheduler(sr);
    const at = (b: ConceptCardBase, now: number): ConceptCard => ({
      ...cardAt(b, now, f),
      recognitionOk: b.recognitionOk,
      productionOk: b.productionOk,
    });
    return {
      bases,
      card: (id) => {
        const b = bases.get(id);
        return b ? at(b, Date.now()) : null;
      },
      all: () => {
        const now = Date.now();
        return new Map([...bases].map(([id, b]) => [id, at(b, now)]));
      },
    };
  }, [
    concepts,
    migration,
    questionAttempts,
    history,
    events,
    sr,
    qs.thresholds,
  ]);
}
