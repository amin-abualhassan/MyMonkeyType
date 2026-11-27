/**
 * File-based practice presets (§5.1): content/decks/*.yaml. A deck's `setup`
 * uses the same keys as the practice URL (setup-url.ts), so a bookmarked
 * setup and a deck are one format:
 *
 *   name: Graph algorithms
 *   description: BFS, DFS, shortest paths, topological order
 *   setup:
 *     kind: [algorithm, problem]
 *     topic: [graph]
 *     sort: weakest
 *     size: 10
 */
import { parse as parseYaml } from "yaml";
import type { PracticeData, Preset } from "../presets/presets.ts";
import { FADE_STYLES, type FadeStyle } from "../engine/fade-styles.ts";
import {
  RECIPE_MODES,
  recipeSchema,
  type RecipeData,
  type RecipeMode,
  type RecipeStep,
} from "../practice/recipes.ts";
import { decodeSetup, SETUP_KEYS } from "./setup-url.ts";
import type { ContentProblem } from "./types.ts";

export const DECKS_DIR = "decks";
const DECK_KEYS = new Set(["name", "description", "setup", "type"]);
const RECIPE_KEYS = new Set(["name", "description", "type", "steps", "pin-one"]);
const STEP_KEYS = new Set(["mode", "source", "size", "fade", "options", "skip-if-empty"]);

export type DeckParse = {
  deck: Preset<PracticeData> | null;
  /** P2-6: a file-based recipe (`type: recipe`) */
  recipe?: Preset<RecipeData> | null;
  problems: ContentProblem[];
};

function toParam(value: unknown): string | null {
  if (Array.isArray(value)) return value.map((v) => String(v)).join(",");
  if (typeof value === "boolean") return value ? "1" : "0";
  if (typeof value === "string" || typeof value === "number") return String(value);
  return null;
}

/** setup keys as a mapping -> the practice URL's query (or problems) */
function toQuery(
  raw: unknown,
  file: string,
  what: string,
  problems: ContentProblem[],
): string {
  if (raw === undefined || raw === null) return "";
  if (typeof raw !== "object" || Array.isArray(raw)) {
    problems.push({ file, line: 1, message: `${what} must be a mapping of practice settings` });
    return "";
  }
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!SETUP_KEYS.includes(key)) {
      problems.push({ file, line: 1, message: `unknown setup key '${key}' in ${what}` });
      continue;
    }
    const param = toParam(value);
    if (param === null) problems.push({ file, line: 1, message: `${what} '${key}' must be text, a number or a list` });
    else query.set(key, param);
  }
  return query.toString();
}

/**
 * A recipe file (P2-6): `type: recipe`, a name, and steps with
 * mode, source (auto / preset:<id> / a mapping of setup keys), size (a
 * count, or seconds like "60s"), fade (auto, 0-3, or a style name), options
 * (setup keys) and skip-if-empty.
 */
function parseRecipe(doc: Record<string, unknown>, file: string): DeckParse {
  const problems: ContentProblem[] = [];
  const fail = (message: string): DeckParse => {
    problems.push({ file, line: 1, message });
    return { deck: null, recipe: null, problems };
  };
  for (const key of Object.keys(doc)) {
    if (!RECIPE_KEYS.has(key)) problems.push({ file, line: 1, message: `unknown recipe key '${key}'` });
  }
  if (typeof doc["name"] !== "string" || !doc["name"].trim()) return fail("a recipe needs a 'name'");
  if (!Array.isArray(doc["steps"]) || doc["steps"].length === 0) return fail("a recipe needs 'steps' (a list)");
  const steps: RecipeStep[] = [];
  (doc["steps"] as unknown[]).forEach((rawStep, i) => {
    const where = `step ${i + 1}`;
    if (!rawStep || typeof rawStep !== "object" || Array.isArray(rawStep)) {
      problems.push({ file, line: 1, message: `${where} must be a mapping` });
      return;
    }
    const st = rawStep as Record<string, unknown>;
    for (const key of Object.keys(st)) {
      if (!STEP_KEYS.has(key)) problems.push({ file, line: 1, message: `unknown key '${key}' in ${where}` });
    }
    const mode = st["mode"];
    if (!(RECIPE_MODES as readonly unknown[]).includes(mode)) {
      problems.push({ file, line: 1, message: `${where}: mode is one of ${RECIPE_MODES.join(", ")}` });
      return;
    }
    const src = st["source"];
    const source =
      src === undefined || src === "auto"
        ? "auto"
        : typeof src === "string" && src.startsWith("preset:")
          ? src
          : `q:${toQuery(src, file, `${where} source`, problems)}`;
    const sizeRaw = st["size"] ?? 10;
    const size =
      typeof sizeRaw === "number" && sizeRaw >= 1
        ? { kind: "count" as const, n: Math.floor(sizeRaw) }
        : typeof sizeRaw === "string" && /^\d+s$/.test(sizeRaw)
          ? { kind: "seconds" as const, n: Number(sizeRaw.slice(0, -1)) }
          : sizeRaw === "limit"
            ? { kind: "limit" as const, n: 0 }
            : null;
    if (!size) {
      problems.push({ file, line: 1, message: `${where}: size is a count, seconds like "60s", or "limit"` });
      return;
    }
    const fadeRaw = st["fade"] ?? "auto";
    const fade: RecipeStep["fade"] =
      fadeRaw === "auto" || fadeRaw === 0 || fadeRaw === 1 || fadeRaw === 2 || fadeRaw === 3
        ? { style: "lines", level: fadeRaw }
        : (FADE_STYLES as readonly unknown[]).includes(fadeRaw)
          ? { style: fadeRaw as FadeStyle, level: "auto" }
          : { style: "lines", level: "auto" };
    if (fade.style === "lines" && fade.level === "auto" && fadeRaw !== "auto") {
      problems.push({ file, line: 1, message: `${where}: fade is auto, 0-3 or a fade style` });
    }
    steps.push({
      mode: mode as RecipeMode,
      source,
      size,
      fade,
      options: toQuery(st["options"], file, `${where} options`, problems),
      skipIfEmpty: st["skip-if-empty"] !== false,
    });
  });
  if (problems.length) return { deck: null, recipe: null, problems };
  const data = recipeSchema.safeParse({
    steps,
    ...(typeof doc["description"] === "string" ? { description: doc["description"] } : {}),
    ...(doc["pin-one"] === true ? { pinOne: true } : {}),
  });
  if (!data.success) return fail(`invalid recipe: ${data.error.issues[0]?.message ?? "bad data"}`);
  const stem = file.split("/").pop()!.replace(/\.ya?ml$/, "");
  return {
    deck: null,
    recipe: { id: `recipe-${stem}`, name: doc["name"].trim(), builtIn: true, data: data.data as RecipeData },
    problems,
  };
}

/** @param file path under content/, e.g. "decks/graphs.yaml" */
export function parseDeck(text: string, file: string): DeckParse {
  const problems: ContentProblem[] = [];
  const fail = (message: string): DeckParse => {
    problems.push({ file, line: 1, message });
    return { deck: null, problems };
  };
  let raw: unknown;
  try {
    raw = parseYaml(text);
  } catch (e) {
    return fail(`invalid YAML: ${(e as Error).message}`);
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fail("a deck is a YAML mapping");
  const doc = raw as Record<string, unknown>;
  if (doc["type"] === "recipe") return parseRecipe(doc, file);
  if (doc["type"] !== undefined && doc["type"] !== "practice")
    return fail("'type' is 'practice' (the default) or 'recipe'");
  for (const key of Object.keys(doc)) {
    if (!DECK_KEYS.has(key)) problems.push({ file, line: 1, message: `unknown deck key '${key}'` });
  }
  if (typeof doc["name"] !== "string" || !doc["name"].trim()) return fail("a deck needs a 'name'");
  if (doc["description"] !== undefined && typeof doc["description"] !== "string") {
    return fail("'description' must be text");
  }
  const setupRaw = doc["setup"] ?? {};
  if (typeof setupRaw !== "object" || Array.isArray(setupRaw) || setupRaw === null) {
    return fail("'setup' must be a mapping of practice settings");
  }
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(setupRaw as Record<string, unknown>)) {
    if (!SETUP_KEYS.includes(key)) {
      problems.push({ file, line: 1, message: `unknown setup key '${key}' (use the practice URL's keys)` });
      continue;
    }
    const param = toParam(value);
    if (param === null) problems.push({ file, line: 1, message: `setup '${key}' must be text, a number or a list` });
    else query.set(key, param);
  }
  if (problems.length) return { deck: null, problems };
  const stem = file.split("/").pop()!.replace(/\.ya?ml$/, "");
  const deck: Preset<PracticeData> = {
    id: `deck-${stem}`,
    name: doc["name"].trim(),
    builtIn: true,
    data: {
      setup: decodeSetup(query),
      ...(typeof doc["description"] === "string" ? { description: doc["description"] } : {}),
    },
  };
  return { deck, problems };
}
