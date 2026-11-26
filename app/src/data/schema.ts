/**
 * Records stored in data/ (§8), shared by the data plugin (node) and the app.
 * Every record carries `v`; migrations.ts upgrades older versions.
 */
import { z } from "zod";

export const ATTEMPT_VERSION = 1;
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
  }),
  defaults: z.object({
    editor: z.string().nullable(),
    appearance: z.string().nullable(),
    practice: z.string().nullable(),
  }),
  lastSession: z.unknown().nullable(),
});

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
