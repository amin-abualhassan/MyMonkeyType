/**
 * Practice-page settings read from the URL besides the setup: the snippet,
 * and appearance overrides for tests and links (font, fs, ln, lig, shape).
 * An absent override means "use the appearance in use".
 */
import { FADE_LEVELS, type FadeLevel } from "../../engine/fade.ts";
import {
  BUILTIN_EDITOR_PRESETS,
  DEFAULT_EDITOR_PRESET_ID,
  type MistakeMode,
} from "../../editor/behavior.ts";

export type PracticeParams = {
  snippetId: string | null;
  editorPresetId: string;
  mode: MistakeMode | null;
  /** a fixed level, or "auto" (mastered + 1) */
  fade: FadeLevel | "auto";
  seed: number;
  prefill: boolean;
  shape: boolean;
  font: string | null;
  size: number | null;
  lineNumbers: boolean | null;
  ligatures: boolean | null;
};

const flag = (v: string | null) => (v === null ? null : v === "1");

const int = (v: string | null, fallback: number) => {
  const n = v === null ? NaN : Number.parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
};

export function readPracticeParams(search: URLSearchParams): PracticeParams {
  const preset = search.get("preset");
  const fade = int(search.get("fade"), -1);
  const mode = search.get("mode");
  return {
    snippetId: search.get("snippet"),
    editorPresetId: BUILTIN_EDITOR_PRESETS.some((p) => p.id === preset)
      ? preset!
      : DEFAULT_EDITOR_PRESET_ID,
    mode: mode === "strict" || mode === "free" ? mode : null,
    fade: (FADE_LEVELS as readonly number[]).includes(fade)
      ? (fade as FadeLevel)
      : "auto",
    seed: int(search.get("seed"), Math.floor(Math.random() * 2 ** 31)),
    prefill: search.get("prefill") !== "0",
    shape: search.get("shape") === "1",
    font: search.get("font"),
    size: search.has("fs") ? int(search.get("fs"), 20) : null,
    lineNumbers: flag(search.get("ln")),
    ligatures: flag(search.get("lig")),
  };
}
