/**
 * Question track attempts (S3), stored in data/question-history.jsonl (one
 * per line, append-only, `v`-versioned), apart from the typing history, so
 * every typing-track reader keeps its exact input. Shared by the data plugin
 * (node) and the app.
 */
import { z } from "zod";
import { QUESTION_TYPES } from "../content/question-types.ts";

export const QUESTION_ATTEMPT_VERSION = 1;
/** S3: a code answer is recorded up to this many characters */
export const MAX_RECORDED_CODE = 4096;

export const questionAttemptSchema = z.object({
  v: z.literal(QUESTION_ATTEMPT_VERSION),
  track: z.literal("question"),
  id: z.string().min(8),
  /** answer (graded, first submission) or typed (the standard answer typed for muscle memory: practice, not a review) */
  kind: z.enum(["answer", "typed"]),
  conceptId: z.string().min(1),
  questionId: z.string().min(1),
  type: z.enum(QUESTION_TYPES),
  startedAt: z.string(),
  finishedAt: z.string(),
  /** ms from the question being shown to the first input (null: none before submitting) */
  firstInputMs: z.number().min(0).nullable(),
  /** ms from the question being shown to the first submission */
  submitMs: z.number().min(0),
  /** code (capped at 4 KB), the fillers, the placed lines, the picked options, the chips */
  answer: z.unknown(),
  ok: z.boolean(),
  /** the verdict's kind (pass, wrong-value, test-failed, …) */
  verdict: z.string(),
  reason: z.string(),
  hints: z.number().int().min(0),
  revealed: z.boolean(),
  /** code types: the answer was the standard one (ignoring formatting) */
  matchedStandard: z.boolean().nullable(),
  /** choice / pattern / parsons: the wrong options (or distractor lines) picked */
  wrongOptions: z.array(z.number().int().min(0)).optional(),
  /** where it was asked: the learning flow's two steps, a review, or practice */
  phase: z.enum(["recognition", "production", "review", "practice"]).optional(),
  sessionId: z.string().nullable(),
  recipeRunId: z.string().optional(),
  /** kind "typed": how the typing went */
  typed: z
    .object({
      completed: z.boolean(),
      accuracy: z.number().min(0).max(1),
      cpm: z.number().min(0),
      activeMs: z.number().min(0),
    })
    .optional(),
});

export type QuestionAttempt = z.infer<typeof questionAttemptSchema>;

export function migrateQuestionAttempt(raw: unknown): QuestionAttempt {
  if (!raw || typeof raw !== "object") throw new Error("record is not an object");
  const v = (raw as { v?: unknown }).v;
  if (typeof v === "number" && v > QUESTION_ATTEMPT_VERSION)
    throw new Error(`record version ${v} is newer than this app (${QUESTION_ATTEMPT_VERSION})`);
  return questionAttemptSchema.parse(raw);
}

/** The answer as recorded: code capped at 4 KB. */
export function recordedAnswer(answer: unknown): unknown {
  if (typeof answer === "string") return answer.slice(0, MAX_RECORDED_CODE);
  if (Array.isArray(answer))
    return answer.map((a) => (typeof a === "string" ? a.slice(0, MAX_RECORDED_CODE) : a));
  return answer;
}

/** user.json `myVersions`: personal alternatives saved from a question's feedback (S2.3). */
export const myVersionSchema = z.object({
  id: z.string().min(1),
  questionId: z.string().min(1),
  /** the snippet unit whose accepted alternatives it joins (the question's `snippet`), if any */
  unitId: z.string().nullable(),
  code: z.string().min(1).max(MAX_RECORDED_CODE),
  savedAt: z.string(),
});
export type MyVersion = z.infer<typeof myVersionSchema>;
