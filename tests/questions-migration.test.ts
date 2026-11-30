/**
 * Question track S6 / S9: the drills left the typing track for concept files.
 * The migration table (content/questions/_migration.yaml) covers every old
 * drill id (tests/fixtures/drill-ids.json, frozen before the drills left
 * content/), and a history of drill attempts replays into the concept cards
 * the way S6 says: a drill attempt counts as an answer on the question its
 * drill became.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { buildIndex } from "../app/src/content/indexer.ts";
import {
  listConceptFiles,
  loadCurriculum,
} from "../app/src/content/questions.ts";
import type { AttemptRecord } from "../app/src/data/schema.ts";
import type { QuestionAttempt } from "../app/src/data/question-schema.ts";
import {
  conceptAnswers,
  replayConcepts,
} from "../app/src/practice/concepts.ts";
import { DEFAULT_SR } from "../app/src/practice/srs.ts";
import drillIds from "./fixtures/drill-ids.json" with { type: "json" };

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const index = buildIndex(path.join(repoRoot, "content"));
const migration = index.migration ?? {};
const questionConcept = new Map(
  index.concepts.flatMap((c) =>
    c.questions.map((q) => [q.id, { concept: c, question: q }] as const),
  ),
);

describe("the migration table", () => {
  it("loads without problems", () => {
    expect(
      index.problems.filter((p) => p.file.endsWith("_migration.yaml")),
    ).toEqual([]);
  });

  it("maps every old drill id to a question", () => {
    const missing = (drillIds as string[]).filter((d) => !migration[d]);
    expect(missing).toEqual([]);
    expect(Object.keys(migration).sort()).toEqual(
      [...(drillIds as string[])].sort(),
    );
  });

  it("maps each drill to the question that kept its id, in its set's folder", () => {
    const wrong: string[] = [];
    for (const d of drillIds as string[]) {
      const [, set, item] = d.split(".", 3) as [string, string, string];
      const hit = questionConcept.get(migration[d]!);
      if (
        !hit ||
        hit.question.qid !== item ||
        !hit.concept.file.startsWith(`questions/python/${set}/`)
      )
        wrong.push(`${d} -> ${migration[d]}`);
    }
    expect(wrong).toEqual([]);
  });

  it("maps every drill to its own question (no two drills share one)", () => {
    const targets = Object.values(migration);
    expect(new Set(targets).size).toBe(targets.length);
  });
});

// ---- a drill history replayed into concept cards ----------------------------------------------

const DAY = 86_400_000;
const T0 = Date.parse("2026-11-01T09:00:00Z");
const iso = (ms: number) => new Date(ms).toISOString();

function drillAttempt(
  snippetId: string,
  at: number,
  over: Partial<AttemptRecord> = {},
): AttemptRecord {
  return {
    v: 1,
    id: `${snippetId}@${at}`,
    snippetId,
    contentHash: "h",
    sessionId: null,
    startedAt: iso(at - 9000),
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
  } as AttemptRecord;
}

function questionAttempt(
  questionId: string,
  at: number,
  ok: boolean,
): QuestionAttempt {
  const hit = questionConcept.get(questionId)!;
  return {
    v: 1,
    track: "question",
    id: `${questionId}@${at}`,
    questionId,
    conceptId: hit.concept.id,
    type: hit.question.type,
    kind: "answer",
    phase: "recognition",
    sessionId: null,
    answer: "x",
    ok,
    verdict: ok ? "pass" : "wrong-value",
    reason: "",
    startedAt: iso(at - 5000),
    finishedAt: iso(at),
    firstInputMs: 1000,
    submitMs: 5000,
    hints: 0,
    revealed: false,
    matchedStandard: true,
    wrongOptions: [],
  };
}

describe("a drill history replays into concept cards (S6)", () => {
  const conceptOf = (drillId: string) =>
    questionConcept.get(migration[drillId]!)!.concept.id;

  it("uses real drills from different concepts", () => {
    const ids = [
      "drill.dicts.count-with-get",
      "drill.dicts.max-key",
      "drill.dicts.merge-with-pipe",
      "drill.dicts.group-with-setdefault",
    ].map(conceptOf);
    expect(new Set(ids).size).toBe(4);
  });

  it("clean recalls count as production, a recognition answer then takes the concept into review", () => {
    const getDefault = conceptOf("drill.dicts.count-with-get");
    const rank = conceptOf("drill.dicts.max-key");
    const merge = conceptOf("drill.dicts.merge-with-pipe");
    const setdefault = conceptOf("drill.dicts.group-with-setdefault");
    const history = [
      // two clean recalls on one concept, no recognition answer yet
      drillAttempt("drill.dicts.count-with-get", T0),
      drillAttempt("drill.dicts.freq-of-freq", T0 + DAY),
      // a recall with mistakes
      drillAttempt("drill.dicts.max-key", T0, { accuracy: 0.8 }),
      // a clean recall, then a clean recognition question in the new track
      drillAttempt("drill.dicts.merge-with-pipe", T0),
      // typing practice on a snippet is not a drill: ignored
      drillAttempt("py.dict.counter", T0),
    ];
    const recognition = index.concepts
      .find((c) => c.id === merge)!
      .questions.find((q) => q.type === "choice" || q.type === "predict")!;
    const attempts = [questionAttempt(recognition.id, T0 + 2 * DAY, true)];
    const answers = conceptAnswers(
      index.concepts,
      migration,
      attempts,
      history,
    );
    expect(answers.filter((a) => a.migrated)).toHaveLength(4);
    const cards = replayConcepts(index.concepts, answers, [], DEFAULT_SR);

    const g = cards.get(getDefault)!;
    expect([g.phase, g.productionOk, g.recognitionOk]).toEqual([
      "learning",
      true,
      false,
    ]);
    const r = cards.get(rank)!;
    expect([r.phase, r.productionOk, r.recognitionOk]).toEqual([
      "learning",
      false,
      false,
    ]);
    const m = cards.get(merge)!;
    expect([m.phase, m.productionOk, m.recognitionOk]).toEqual([
      "review",
      true,
      true,
    ]);
    expect(m.fsrs).not.toBeNull();
    expect(cards.get(setdefault)!.phase).toBe("new");
    // the drill attempts counted on the questions their drills became
    expect(g.log.map((l) => l.questionId)).toEqual([
      migration["drill.dicts.count-with-get"],
      migration["drill.dicts.freq-of-freq"],
    ]);
  });

  it("without the migration table, drill attempts count for nothing", () => {
    const history = [drillAttempt("drill.dicts.count-with-get", T0)];
    const answers = conceptAnswers(index.concepts, undefined, [], history);
    expect(answers).toEqual([]);
  });
});

describe("the curriculum order of new concepts", () => {
  const contentDir = path.join(repoRoot, "content");
  const curriculum = loadCurriculum(contentDir);

  it("lists every folder that holds concept files, once", () => {
    expect(new Set(curriculum).size).toBe(curriculum.length);
    const unlisted = listConceptFiles(contentDir).filter(
      (f) => !curriculum.some((c) => f.startsWith(`questions/${c}/`)),
    );
    expect(unlisted).toEqual([]);
  });

  it("orders the index: the Python sets first, in the drill sheet's order, problems last", () => {
    const files = index.concepts.map((c) => c.file);
    const first = (prefix: string) =>
      files.findIndex((f) => f.startsWith(`questions/${prefix}/`));
    expect(first("python/strings-basics")).toBe(
      files.findIndex((f) => !f.startsWith("questions/my-misses/")),
    );
    expect(first("python/strings-basics")).toBeLessThan(first("python/dicts"));
    expect(first("python/complexity")).toBeLessThan(first("patterns"));
    expect(first("algorithms")).toBeLessThan(first("problems"));
    expect(files.at(-1)!.startsWith("questions/problems/")).toBe(true);
  });
});
