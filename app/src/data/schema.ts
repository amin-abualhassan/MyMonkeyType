/**
 * Records stored in data/ (§8), shared by the data plugin (node) and the app.
 * Every record carries `v`; migrations.ts upgrades older versions.
 */
import { z } from "zod";
import { myVersionSchema } from "./question-schema.ts";

export const ATTEMPT_VERSION = 1;

/** Phase 2 practice modes an attempt can be recorded with (absent = "normal"). */
export const PRACTICE_MODES = [
  "normal",
  "chunk",
  "cloze",
  "sprint",
  "symbol-drill",
  // question track: a session of questions (no attempt is recorded with this
  // mode), and a solution written from blank, graded by the snippet's tests
  "questions",
  "solve",
] as const;
export type PracticeMode = (typeof PRACTICE_MODES)[number];
export const USER_VERSION = 1;

const pos = { line: z.number().int().min(0), col: z.number().int().min(0) };

export const attemptSchema = z.object({
  v: z.literal(ATTEMPT_VERSION),
  id: z.string().min(8),
  snippetId: z.string().min(1),
  contentHash: z.string(),
  sessionId: z.string().nullable(),
  startedAt: z.string(),
  finishedAt: z.string(),
  completed: z.boolean(),
  submittedWithMistakes: z.boolean(),
  mistakesLeft: z.number().int().min(0),
  fadeLevel: z.number().int().min(0).max(3),
  fadeSeed: z.number().int(),
  mistakeMode: z.enum(["strict", "free"]),
  editorPresetId: z.string(),
  usedPrefill: z.boolean(),
  activeMs: z.number().min(0),
  effectiveChars: z.number().int().min(0),
  cpm: z.number().min(0),
  wpm: z.number().min(0),
  keystrokes: z.number().int().min(0),
  contentKeystrokes: z.number().int().min(0),
  correctKeystrokes: z.number().int().min(0),
  accuracy: z.number().min(0).max(1),
  backspaces: z.number().int().min(0),
  pasteAttempts: z.number().int().min(0),
  errors: z.array(
    z.object({ ...pos, expected: z.string(), typed: z.string(), at: z.number().min(0) }),
  ),
  hesitations: z.array(z.object({ ...pos, ms: z.number().min(0) })),
  hints: z.array(z.object({ ...pos, kind: z.enum(["token", "line"]) })),
  timePerLine: z.array(z.number().min(0)),
  // ---- Phase 2 (docs/PLAN_PHASE2.md); all optional, absent = Phase 1 ----
  /** how the attempt was practised; absent = normal */
  mode: z.enum(PRACTICE_MODES).optional(),
  /** chunk practice (P2-2): the target lines typed, 0-based inclusive */
  chunk: z
    .object({ startLine: z.number().int().min(0), endLine: z.number().int().min(0) })
    .optional(),
  /** P2-1.3; absent = lines */
  fadeStyle: z.enum(["lines", "identifiers", "first-letters", "blocks"]).optional(),
  /** share of the typed characters the fade hid */
  hiddenShare: z.number().min(0).max(1).optional(),
  /** blocks style: which block was hidden */
  blockIndex: z.number().int().min(0).optional(),
  /** cloze (P2-3) */
  cloze: z
    .object({
      density: z.enum(["low", "medium", "high"]),
      strategies: z.array(z.string()),
      seed: z.number().int(),
      blanks: z.array(
        z.object({
          ...pos,
          answer: z.string(),
          firstTry: z.string(),
          errors: z.number().int().min(0),
          hints: z.number().int().min(0),
        }),
      ),
    })
    .optional(),
  /** sprint / symbol drill (P2-4): the stream this item belonged to */
  sprintId: z.string().optional(),
  /** symbol drill items are fragments, not snippets: what was typed */
  drill: z.object({ text: z.string(), source: z.string() }).optional(),
  /** a recipe run (P2-6) this attempt belonged to */
  recipeRunId: z.string().optional(),
  // ---- Phase 2.5 drills (optional; absent on everything else) ----
  /** recall-first units: ms from the item being shown to its first key (editor focused) */
  firstKeyMs: z.number().min(0).optional(),
  /** recall-first units: the longest single stretch away from the window, when there was one */
  awayMs: z.number().min(0).optional(),
  /** the whole answer was revealed (Ctrl+'): rated Again, never clean */
  revealed: z.literal(true).optional(),
  /** which accepted alternative was typed (absent = the canonical answer) */
  alt: z.number().int().min(1).max(4).optional(),
  // ---- question track (optional) ----
  /** solve from blank (mode "solve"): the tests' verdict and the code */
  solve: z
    .object({
      ok: z.boolean(),
      verdict: z.string(),
      reason: z.string(),
      code: z.string(),
      firstInputMs: z.number().min(0).nullable(),
      submitMs: z.number().min(0),
      hints: z.number().int().min(0),
    })
    .optional(),
});

export type AttemptRecord = z.infer<typeof attemptSchema>;

/** user.json: settings, presets and per-snippet marks. Settings/presets grow in M4/M5. */
export const userSchema = z.object({
  v: z.literal(USER_VERSION),
  stars: z.array(z.string()),
  flags: z.array(z.string()),
  hidden: z.array(z.string()),
  settings: z.record(z.string(), z.unknown()),
  presets: z.object({
    editor: z.array(z.unknown()),
    appearance: z.array(z.unknown()),
    practice: z.array(z.unknown()),
    /** P2-6: recipes, the fourth preset kind (absent before Phase 2) */
    recipe: z.array(z.unknown()).optional(),
  }),
  defaults: z.object({
    editor: z.string().nullable(),
    appearance: z.string().nullable(),
    practice: z.string().nullable(),
    recipe: z.string().nullable().optional(),
  }),
  lastSession: z.unknown().nullable(),
  // ---- Phase 2: optional, so a Phase 1 user.json reads unchanged ----
  /** P2-5.2: card actions (reset, bury, suspend, unsuspend, forget mastery) */
  srEvents: z.array(z.unknown()).optional(),
  /** P2-4.1: one summary per sprint or symbol drill (kind "sprint") */
  sprints: z.array(z.unknown()).optional(),
  // ---- question track (optional) ----
  /** S2.3 Save my version: personal alternatives (also accepted by the typing track) */
  myVersions: z.array(myVersionSchema).optional(),
});

/** P2-4.1: the summary of one sprint (its items are attempts with its sprintId). */
export const sprintRecordSchema = z.object({
  v: z.literal(1),
  kind: z.literal("sprint"),
  id: z.string().min(1),
  mode: z.enum(["sprint", "symbol-drill"]),
  /** what the items came from: a setup query or a preset id */
  source: z.string(),
  sourceLabel: z.string(),
  startedAt: z.string(),
  finishedAt: z.string(),
  size: z.union([
    z.object({ kind: z.literal("seconds"), n: z.number().int().min(1) }),
    z.object({ kind: z.literal("items"), n: z.number().int().min(1) }),
  ]),
  attemptIds: z.array(z.string()),
  items: z.number().int().min(0),
  activeMs: z.number().min(0),
  cpm: z.number().min(0),
  accuracy: z.number().min(0).max(1),
  errors: z.number().int().min(0),
});
export type SprintRecord = z.infer<typeof sprintRecordSchema>;

export type UserState = z.infer<typeof userSchema>;

export function defaultUser(): UserState {
  return {
    v: USER_VERSION,
    stars: [],
    flags: [],
    hidden: [],
    settings: {},
    presets: { editor: [], appearance: [], practice: [] },
    defaults: { editor: null, appearance: null, practice: null },
    lastSession: null,
  };
}
