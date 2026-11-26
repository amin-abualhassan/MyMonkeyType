/**
 * Practice options the spec makes configurable (§4.6 idle pause and
 * hesitation threshold, §5.3 mastery), stored in user.json settings.
 */
import { DEFAULT_MASTERY, type MasteryOptions } from "./mastery.ts";

export const PRACTICE_OPTIONS_KEY = "practice";

export type PracticeOptions = {
  /** the clock stops after this long without a key (s) */
  idleSec: number;
  /** a pause this long before a key is a hesitation (s) */
  hesitationSec: number;
  mastery: MasteryOptions;
};

export const DEFAULT_PRACTICE_OPTIONS: PracticeOptions = {
  idleSec: 10,
  hesitationSec: 2,
  mastery: DEFAULT_MASTERY,
};

const num = (v: unknown, lo: number, hi: number, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi
    ? v
    : fallback;

/** Reads the options from settings; anything missing or out of range falls back. */
export function practiceOptions(
  settings: Record<string, unknown>,
): PracticeOptions {
  const raw = (settings[PRACTICE_OPTIONS_KEY] ?? {}) as Record<string, unknown>;
  const m = (raw["mastery"] ?? {}) as Record<string, unknown>;
  const d = DEFAULT_PRACTICE_OPTIONS;
  return {
    idleSec: num(raw["idleSec"], 2, 120, d.idleSec),
    hesitationSec: num(raw["hesitationSec"], 0.5, 30, d.hesitationSec),
    mastery: {
      minAccuracy: num(m["minAccuracy"], 0.5, 1, d.mastery.minAccuracy),
      window: Math.round(num(m["window"], 1, 10, d.mastery.window)),
    },
  };
}
