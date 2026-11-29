/**
 * Phase 2.5 drill options (user.json `settings.drills`): accepting either
 * quote style (applies to all content, D2.4) and showing the expected output
 * before typing (D2.2). Kept apart from Phase 1's practice options, whose
 * shape their tests pin down.
 */
import type { DrillType } from "../content/types.ts";

export const DRILL_OPTIONS_KEY = "drills";

export type DrillOptions = {
  /** a string literal may be typed with `'` or `"` (D2.4), every snippet */
  eitherQuotes: boolean;
  /** show "→ expected" under the prompt before typing (never for predict) */
  showExpected: boolean;
};

export const DEFAULT_DRILL_OPTIONS: DrillOptions = {
  eitherQuotes: true,
  showExpected: true,
};

export function drillOptions(settings: Record<string, unknown>): DrillOptions {
  const raw = (settings[DRILL_OPTIONS_KEY] ?? {}) as Record<string, unknown>;
  const d = DEFAULT_DRILL_OPTIONS;
  const bool = (v: unknown, fallback: boolean) =>
    typeof v === "boolean" ? v : fallback;
  return {
    eitherQuotes: bool(raw["eitherQuotes"], d.eitherQuotes),
    showExpected: bool(raw["showExpected"], d.showExpected),
  };
}

/**
 * The expected result to show before typing: never for predict (it is the
 * answer), else only when the setting is on.
 */
export function expectedBeforeTyping(
  unit: {
    drillType?: DrillType | null;
    expect?: string | null;
    expectStdout?: string | null;
  },
  opts: DrillOptions,
): string | null {
  if (!opts.showExpected || !unit.drillType || unit.drillType === "predict")
    return null;
  return expectedText(unit);
}

/** "→ …" text of a unit's expected result (value, else what it prints). */
export function expectedText(unit: {
  expect?: string | null;
  expectStdout?: string | null;
}): string | null {
  if (unit.expect) return unit.expect;
  if (unit.expectStdout) return unit.expectStdout.replace(/\n$/, "");
  return null;
}
