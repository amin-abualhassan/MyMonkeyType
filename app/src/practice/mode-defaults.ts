/**
 * Your defaults for the Phase 2 modes (docs/PLAN_PHASE2.md P2-7, Settings →
 * fill in the blanks / sprints / symbol drills), kept in user.json
 * `settings.modeDefaults`. A setup that names its own values (URL keys,
 * presets, recipe steps) keeps them; these fill in what it leaves out.
 * Pure; anything unreadable falls back to the built-in default, field by
 * field.
 */
import {
  CLOZE_STRATEGIES,
  DEFAULT_CLOZE,
  DEFAULT_DRILL,
  DEFAULT_STREAM,
  type ClozeSettings,
  type DrillSettings,
  type SessionSettings,
  type StreamSize,
} from "../content/filters.ts";

export const MODE_DEFAULTS_KEY = "modeDefaults";

export type ModeDefaults = {
  cloze: ClozeSettings;
  /** a sprint's length */
  sprint: StreamSize;
  /** a symbol drill's length */
  drillSize: StreamSize;
  drill: DrillSettings;
};

export const DEFAULT_MODES: ModeDefaults = {
  cloze: DEFAULT_CLOZE,
  sprint: DEFAULT_STREAM,
  drillSize: DEFAULT_STREAM,
  drill: DEFAULT_DRILL,
};

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};

function size(v: unknown, fallback: StreamSize): StreamSize {
  const o = obj(v);
  const n = o["n"];
  if (
    (o["kind"] === "seconds" || o["kind"] === "items") &&
    typeof n === "number" &&
    Number.isInteger(n) &&
    n >= 1 &&
    n <= 3600
  )
    return { kind: o["kind"], n };
  return fallback;
}

/** Reads `settings.modeDefaults` (field by field). */
export function readModeDefaults(raw: unknown): ModeDefaults {
  const o = obj(raw);
  const c = obj(o["cloze"]);
  const strategies = Array.isArray(c["strategies"])
    ? CLOZE_STRATEGIES.filter((s) => (c["strategies"] as unknown[]).includes(s))
    : DEFAULT_CLOZE.strategies;
  const density = c["density"];
  const d = obj(o["drill"]);
  const share = d["realShare"];
  const k = d["k"];
  return {
    cloze: {
      strategies: strategies.length ? strategies : DEFAULT_CLOZE.strategies,
      density:
        density === "low" || density === "medium" || density === "high"
          ? density
          : DEFAULT_CLOZE.density,
      showLength:
        typeof c["showLength"] === "boolean"
          ? c["showLength"]
          : DEFAULT_CLOZE.showLength,
    },
    sprint: size(o["sprint"], DEFAULT_MODES.sprint),
    drillSize: size(o["drillSize"], DEFAULT_MODES.drillSize),
    drill: {
      realShare:
        typeof share === "number" && share >= 0 && share <= 1
          ? share
          : DEFAULT_DRILL.realShare,
      k:
        typeof k === "number" && Number.isInteger(k) && k >= 1 && k <= 30
          ? k
          : DEFAULT_DRILL.k,
    },
  };
}

/** The session with your defaults where it names no value of its own. */
export function withModeDefaults(
  s: SessionSettings,
  d: ModeDefaults,
): SessionSettings {
  const mode = s.practiceMode ?? "normal";
  return {
    ...s,
    ...(mode === "cloze" && !s.cloze ? { cloze: d.cloze } : {}),
    ...(mode === "sprint" && !s.stream ? { stream: d.sprint } : {}),
    ...(mode === "symbol-drill" && !s.stream ? { stream: d.drillSize } : {}),
    ...(mode === "symbol-drill" && !s.drill ? { drill: d.drill } : {}),
  };
}
