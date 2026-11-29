/**
 * Concept cards (question track S3, S9): ratings at every boundary, the
 * learning flow into review, reviews and events, a deterministic replay, the
 * migration of drill attempts (S6), question rotation and session planning.
 */
import { describe, expect, it } from "vitest";
import { Rating } from "ts-fsrs";
import type { PublicConcept, QuestionType } from "../content/question-types.ts";
import type { AttemptRecord } from "../data/schema.ts";
import type { QuestionAttempt } from "../data/question-schema.ts";
import {
  DEFAULT_THRESHOLDS,
  answersFromDrills,
  answersFromQuestions,
  learningNeeds,
  pickQuestion,
  questionSettings,
  rateQuestionAttempt,
  rateSolveAttempt,
  replayConcept,
  replayConcepts,
  shuffled,
  type ConceptAnswer,
} from "./concepts.ts";
import { conceptToday, planQuestionSession } from "./question-session.ts";
import { DEFAULT_SR, cardAt, scheduler, type SrEvent } from "./srs.ts";

const DAY = 86_400_000;
const T0 = Date.parse("2026-11-01T09:00:00Z");
const iso = (ms: number) => new Date(ms).toISOString();

const unit = (id: string, types: QuestionType[]) => ({
  id,
  questions: types.map((t, i) => ({ id: `${id}.q${i}`, type: t })),
});

let n = 0;
function ans(
  conceptId: string,
  questionId: string,
  type: QuestionType,
  at: number,
  over: Partial<ConceptAnswer> = {},
): ConceptAnswer {
  return {
    id: `a${n++}`,
    at: iso(at),
    conceptId,
    questionId,
    type,
    kind: "answer",
    clean: true,
    rating: Rating.Good,
    ...over,
  };
}

const rated = (over: Partial<QuestionAttempt> = {}) =>
  ({
    ok: true,
    hints: 0,
    revealed: false,
    submitMs: 20_000,
    type: "choice",
    ...over,
  }) as Pick<
    QuestionAttempt,
    "ok" | "hints" | "revealed" | "submitMs" | "type"
  >;

describe("rating a question attempt (S3)", () => {
  const t = DEFAULT_THRESHOLDS.choice; // fast 8 s, slow 30 s
  it("Again when wrong, with a hint or after a reveal", () => {
    expect(rateQuestionAttempt(rated({ ok: false, submitMs: 1000 }))).toBe(
      Rating.Again,
    );
    expect(rateQuestionAttempt(rated({ hints: 1, submitMs: 1000 }))).toBe(
      Rating.Again,
    );
    expect(rateQuestionAttempt(rated({ revealed: true, submitMs: 1000 }))).toBe(
      Rating.Again,
    );
  });
  it("Hard past the slow threshold, Easy under the fast one, Good at both boundaries", () => {
    expect(rateQuestionAttempt(rated({ submitMs: t.slowMs + 1 }))).toBe(
      Rating.Hard,
    );
    expect(rateQuestionAttempt(rated({ submitMs: t.slowMs }))).toBe(
      Rating.Good,
    );
    expect(rateQuestionAttempt(rated({ submitMs: t.fastMs }))).toBe(
      Rating.Good,
    );
    expect(rateQuestionAttempt(rated({ submitMs: t.fastMs - 1 }))).toBe(
      Rating.Easy,
    );
  });
  it("uses each type's own thresholds, and your settings", () => {
    expect(
      rateQuestionAttempt(rated({ type: "write", submitMs: 60_000 })),
    ).toBe(Rating.Good);
    expect(
      rateQuestionAttempt(rated({ type: "choice", submitMs: 60_000 })),
    ).toBe(Rating.Hard);
    const s = questionSettings({
      questions: { thresholds: { choice: { fastMs: 70_000, slowMs: 90_000 } } },
    });
    expect(rateQuestionAttempt(rated({ submitMs: 60_000 }), s.thresholds)).toBe(
      Rating.Easy,
    );
    // swapped thresholds are put in order
    const w = questionSettings({
      questions: { thresholds: { choice: { fastMs: 90_000, slowMs: 10_000 } } },
    });
    expect(w.thresholds.choice).toEqual({ fastMs: 10_000, slowMs: 90_000 });
  });
  it("solve from blank: Again when the tests fail or with a hint, else by time", () => {
    expect(rateSolveAttempt({ ok: false, hints: 0, submitMs: 1 })).toBe(
      Rating.Again,
    );
    expect(rateSolveAttempt({ ok: true, hints: 1, submitMs: 1 })).toBe(
      Rating.Again,
    );
    expect(rateSolveAttempt({ ok: true, hints: 0, submitMs: 60_000 })).toBe(
      Rating.Easy,
    );
    expect(
      rateSolveAttempt({ ok: true, hints: 0, submitMs: 10 * 60_000 }),
    ).toBe(Rating.Good);
    expect(
      rateSolveAttempt({ ok: true, hints: 0, submitMs: 30 * 60_000 }),
    ).toBe(Rating.Hard);
  });
  it("defaults: new concepts a day, production weighted 2×, auto-advance off", () => {
    const s = questionSettings({});
    expect(s.newConceptsPerDay).toBe(8);
    expect(s.typeWeights.write).toBe(2);
    expect(s.typeWeights.parsons).toBe(2);
    expect(s.typeWeights.choice).toBe(1);
    expect(s.autoAdvance).toBe(false);
  });
});

describe("the learning flow and reviews (S3)", () => {
  const u = unit("c.a", ["choice", "write", "predict"]);

  it("needs a recognition and a production question, both right on the first submission", () => {
    expect(learningNeeds(u)).toEqual({
      recognition: ["choice", "predict"],
      production: ["write"],
    });
    const a1 = ans("c.a", "c.a.q0", "choice", T0);
    const c1 = replayConcept(u, [a1], [], DEFAULT_SR);
    expect(c1.phase).toBe("learning");
    expect(c1.recognitionOk).toBe(true);
    expect(c1.introducedAt).toBe(a1.at);
    // a production question with a hint doesn't count
    const a2 = ans("c.a", "c.a.q1", "write", T0 + 60_000, {
      clean: false,
      rating: Rating.Again,
    });
    expect(replayConcept(u, [a1, a2], [], DEFAULT_SR).phase).toBe("learning");
    const a3 = ans("c.a", "c.a.q1", "write", T0 + 120_000);
    const c3 = replayConcept(u, [a1, a2, a3], [], DEFAULT_SR);
    expect(c3.phase).toBe("review");
    expect(c3.masteredAt).toBe(a3.at);
    expect(c3.log.filter((l) => l.rating !== null)).toHaveLength(1);
    expect(c3.log.at(-1)).toMatchObject({
      questionId: "c.a.q1",
      qtype: "write",
      rating: Rating.Good,
    });
  });

  it("a concept without production questions enters review on recognition alone", () => {
    const v = unit("c.b", ["pattern", "complexity", "choice"]);
    expect(learningNeeds(v).production).toEqual([]);
    expect(
      replayConcept(v, [ans("c.b", "c.b.q0", "pattern", T0)], [], DEFAULT_SR)
        .phase,
    ).toBe("review");
    // with no choice / predict / pattern, trace and complexity recognise
    expect(
      learningNeeds(unit("c.c", ["trace", "write", "fill"])).recognition,
    ).toEqual(["trace"]);
  });

  it("in review: the first answer of a day is a review, later ones practice", () => {
    const a = [
      ans("c.a", "c.a.q0", "choice", T0),
      ans("c.a", "c.a.q1", "write", T0 + 1000),
      ans("c.a", "c.a.q2", "predict", T0 + 2000, { rating: Rating.Easy }),
      ans("c.a", "c.a.q0", "choice", T0 + 3 * DAY, { rating: Rating.Hard }),
    ];
    const c = replayConcept(u, a, [], DEFAULT_SR);
    expect(c.log.map((l) => l.rating)).toEqual([
      null,
      Rating.Good,
      null,
      Rating.Hard,
    ]);
    const all = replayConcept(u, a, [], {
      ...DEFAULT_SR,
      firstReviewOfDayOnly: false,
    });
    expect(all.log.map((l) => l.rating)).toEqual([
      null,
      Rating.Good,
      Rating.Easy,
      Rating.Hard,
    ]);
  });

  it("Type it is practice: it never changes the phase", () => {
    const typed = ans("c.a", "c.a.q1", "write", T0, {
      kind: "typed",
      clean: false,
    });
    const c = replayConcept(u, [typed], [], DEFAULT_SR);
    expect(c.phase).toBe("new");
    expect(c.log).toHaveLength(1);
    expect(c.log[0]!.rating).toBeNull();
    expect(c.introducedAt).toBeNull();
  });

  it("card events on concept:<id>: reset, suspend, bury", () => {
    const a = [
      ans("c.a", "c.a.q0", "choice", T0),
      ans("c.a", "c.a.q1", "write", T0 + 1000),
    ];
    const ev = (
      type: SrEvent["type"],
      at: number,
      cardId = "concept:c.a",
    ): SrEvent => ({
      id: `e${at}`,
      at: iso(at),
      type,
      cardId,
    });
    expect(
      replayConcept(u, a, [ev("reset", T0 + 2000)], DEFAULT_SR).phase,
    ).toBe("new");
    expect(
      replayConcept(u, a, [ev("reset", T0 + 2000, "c.a")], DEFAULT_SR).phase,
    ).toBe("review");
    expect(
      replayConcept(u, a, [ev("suspend", T0 + 2000)], DEFAULT_SR).suspended,
    ).toBe(true);
    const buried = replayConcept(u, a, [ev("bury", T0 + 2000)], DEFAULT_SR);
    expect(cardAt(buried, T0 + 3000, scheduler(DEFAULT_SR)).state).toBe(
      "buried",
    );
  });

  it("is deterministic: the same answers in any order give the same cards", () => {
    const a = [
      ans("c.a", "c.a.q0", "choice", T0),
      ans("c.a", "c.a.q1", "write", T0 + 1000),
      ans("c.a", "c.a.q2", "predict", T0 + 2 * DAY, { rating: Rating.Again }),
      ans("c.a", "c.a.q1", "write", T0 + 5 * DAY),
    ];
    const one = replayConcepts([u], a, [], DEFAULT_SR).get("c.a");
    const two = replayConcepts([u], [...a].reverse(), [], DEFAULT_SR).get(
      "c.a",
    );
    expect(two).toEqual(one);
    expect(one!.fsrs!.lapses).toBe(1);
  });
});

describe("question attempts and old drill attempts as replay input", () => {
  it("rates recorded attempts, typed ones never clean", () => {
    const base = {
      v: 1 as const,
      track: "question" as const,
      conceptId: "c.a",
      questionId: "c.a.q0",
      type: "choice" as const,
      startedAt: iso(T0),
      finishedAt: iso(T0),
      firstInputMs: 100,
      submitMs: 5000,
      answer: [0],
      verdict: "pass",
      reason: "Correct.",
      hints: 0,
      revealed: false,
      matchedStandard: null,
      sessionId: null,
    };
    const [a, b, c] = answersFromQuestions([
      { ...base, id: "q-1", kind: "answer", ok: true },
      { ...base, id: "q-2", kind: "answer", ok: true, hints: 1 },
      { ...base, id: "q-3", kind: "typed", ok: true },
    ]);
    expect([a!.clean, a!.rating]).toEqual([true, Rating.Easy]);
    expect([b!.clean, b!.rating]).toEqual([false, Rating.Again]);
    expect(c!.clean).toBe(false);
  });

  it("S6: drill attempts count towards the concept their drill became", () => {
    const drill = (
      id: string,
      at: number,
      over: Partial<AttemptRecord> = {},
    ): AttemptRecord =>
      ({
        v: 1,
        id,
        snippetId: "drill.heapq.max-heap",
        contentHash: "h",
        sessionId: null,
        startedAt: iso(at),
        finishedAt: iso(at),
        completed: true,
        submittedWithMistakes: false,
        mistakesLeft: 0,
        fadeLevel: 3,
        fadeSeed: 1,
        mistakeMode: "strict",
        editorPresetId: "leetcode",
        usedPrefill: true,
        activeMs: 9000,
        effectiveChars: 30,
        cpm: 200,
        wpm: 40,
        keystrokes: 30,
        contentKeystrokes: 30,
        correctKeystrokes: 30,
        accuracy: 1,
        backspaces: 0,
        pasteAttempts: 0,
        errors: [],
        hesitations: [],
        hints: [],
        timePerLine: [9000],
        firstKeyMs: 2000,
        ...over,
      }) as AttemptRecord;
    const migration = { "drill.heapq.max-heap": "c.a.q1" };
    const questions = new Map([
      ["c.a.q1", { conceptId: "c.a", type: "write" as QuestionType }],
    ]);
    const history = [
      drill("d1", T0, { accuracy: 0.8 }),
      drill("d2", T0 + DAY),
      { ...drill("t1", T0), snippetId: "py.other" },
    ];
    const mapped = answersFromDrills(history, migration, questions);
    expect(
      mapped.map((m) => [m.questionId, m.clean, m.rating, m.migrated]),
    ).toEqual([
      ["c.a.q1", false, Rating.Again, true],
      ["c.a.q1", true, Rating.Easy, true],
    ]);
    // with a recognition answer, the clean drill recall takes the concept into review
    const u = unit("c.a", ["choice", "write"]);
    const all = [ans("c.a", "c.a.q0", "choice", T0 - 1000), ...mapped];
    expect(replayConcept(u, all, [], DEFAULT_SR).phase).toBe("review");
  });
});

describe("picking a question (S3)", () => {
  const qs = [
    { id: "q.w", type: "write" as const },
    { id: "q.c", type: "choice" as const },
    { id: "q.p", type: "predict" as const },
    { id: "q.f", type: "fill" as const },
  ];
  const weights = questionSettings({}).typeWeights;

  it("never the type or the question of the last 2 reviews, when another is left", () => {
    for (let seed = 1; seed < 200; seed++) {
      const q = pickQuestion(qs, {
        recent: [
          { questionId: "q.w", qtype: "write" },
          { questionId: "q.c", qtype: "choice" },
        ],
        weights,
        seed,
      })!;
      expect(["q.p", "q.f"]).toContain(q.id);
    }
    // only older history counts beyond the last 2
    const q = pickQuestion(qs, {
      recent: [
        { questionId: "q.p", qtype: "predict" },
        { questionId: "q.w", qtype: "write" },
        { questionId: "q.c", qtype: "choice" },
      ],
      weights,
      seed: 3,
      types: ["predict", "write"],
    })!;
    expect(q.id).toBe("q.p");
  });

  it("relaxes when nothing else is left, and is seeded", () => {
    const one = [{ id: "q.w", type: "write" as const }];
    expect(
      pickQuestion(one, {
        recent: [{ questionId: "q.w", qtype: "write" }],
        weights,
        seed: 1,
      })!.id,
    ).toBe("q.w");
    const a = pickQuestion(qs, { recent: [], weights, seed: 42 });
    expect(pickQuestion(qs, { recent: [], weights, seed: 42 })).toEqual(a);
  });

  it("weights production types 2× by default", () => {
    const count: Record<string, number> = {};
    for (let seed = 0; seed < 6000; seed++) {
      const q = pickQuestion(qs, { recent: [], weights, seed })!;
      count[q.type] = (count[q.type] ?? 0) + 1;
    }
    const prod = (count["write"]! + count["fill"]!) / 6000;
    expect(prod).toBeGreaterThan(0.6);
    expect(prod).toBeLessThan(0.73);
  });

  it("reshuffles: seeded, never the authored order", () => {
    for (let s = 0; s < 50; s++) {
      const o = shuffled(4, s);
      expect([...o].sort()).toEqual([0, 1, 2, 3]);
      expect(o).not.toEqual([0, 1, 2, 3]);
      expect(shuffled(4, s)).toEqual(o);
    }
  });
});

describe("planning a question session (S7)", () => {
  const concept = (id: string, types: QuestionType[]): PublicConcept => ({
    id,
    title: id,
    topic: "heap",
    tags: [],
    difficulty: "easy",
    notes: "n",
    related: [],
    snippets: [],
    file: `questions/${id}.yaml`,
    path: "",
    questions: types.map(
      (t, i) =>
        ({ id: `${id}.q${i}`, type: t }) as PublicConcept["questions"][number],
    ),
  });
  const concepts = [
    concept("c.due", ["choice", "write"]),
    concept("c.learn", ["choice", "write"]),
    concept("c.new1", ["predict", "fill"]),
    concept("c.new2", ["choice", "parsons"]),
  ];
  const now = T0 + 30 * DAY;
  const answers = [
    ans("c.due", "c.due.q0", "choice", T0),
    ans("c.due", "c.due.q1", "write", T0 + 1000),
    ans("c.learn", "c.learn.q0", "choice", now - DAY),
  ];
  const cards = () => {
    const bases = replayConcepts(concepts, answers, [], DEFAULT_SR);
    const f = scheduler(DEFAULT_SR);
    return new Map(
      [...bases].map(([id, b]) => [
        id,
        {
          ...cardAt(b, now, f),
          recognitionOk: b.recognitionOk,
          productionOk: b.productionOk,
        },
      ]),
    );
  };
  const weights = questionSettings({}).typeWeights;

  it("due reviews first, then the learning flow, then new concepts within the budget", () => {
    const items = planQuestionSession({
      concepts,
      cards: cards(),
      src: {},
      size: 10,
      now,
      sr: DEFAULT_SR,
      weights,
      newLeft: 1,
      seed: 1,
      attempts: [],
    });
    expect(items[0]).toMatchObject({
      kind: "ask",
      conceptId: "c.due",
      phase: "review",
    });
    // c.learn: recognition done, so only its production question
    expect(items[1]).toMatchObject({
      kind: "ask",
      conceptId: "c.learn",
      questionId: "c.learn.q1",
      phase: "production",
    });
    // one new concept: intro, recognition, production
    expect(items.slice(2)).toEqual([
      { kind: "intro", conceptId: "c.new1" },
      {
        kind: "ask",
        conceptId: "c.new1",
        questionId: "c.new1.q0",
        phase: "recognition",
      },
      {
        kind: "ask",
        conceptId: "c.new1",
        questionId: "c.new1.q1",
        phase: "production",
      },
    ]);
    const today = conceptToday(cards(), now, DEFAULT_SR, 8);
    expect(today.due).toEqual(["c.due"]);
    expect(today.learning).toEqual(["c.learn"]);
  });

  it("filters: a type quick pick asks that type; states; explicit questions in order", () => {
    const byType = planQuestionSession({
      concepts,
      cards: cards(),
      src: { types: ["choice"] },
      size: 10,
      now,
      sr: DEFAULT_SR,
      weights,
      newLeft: 8,
      seed: 1,
      attempts: [],
    });
    expect(
      byType.every((i) => i.kind === "ask" && i.questionId.endsWith(".q0")),
    ).toBe(true);
    expect(byType.map((i) => i.conceptId)).toEqual([
      "c.due",
      "c.learn",
      "c.new2",
    ]);
    const dueOnly = planQuestionSession({
      concepts,
      cards: cards(),
      src: { states: ["due"] },
      size: 10,
      now,
      sr: DEFAULT_SR,
      weights,
      newLeft: 8,
      seed: 1,
      attempts: [],
    });
    expect(dueOnly.map((i) => i.conceptId)).toEqual(["c.due"]);
    const exact = planQuestionSession({
      concepts,
      cards: cards(),
      src: { questions: ["c.new2.q1", "c.due.q0"] },
      size: 1,
      now,
      sr: DEFAULT_SR,
      weights,
      newLeft: 0,
      seed: 1,
      attempts: [],
    });
    expect(exact).toEqual([
      {
        kind: "ask",
        conceptId: "c.new2",
        questionId: "c.new2.q1",
        phase: "production",
      },
      {
        kind: "ask",
        conceptId: "c.due",
        questionId: "c.due.q0",
        phase: "review",
      },
    ]);
  });
});
