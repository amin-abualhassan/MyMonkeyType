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
import { decodeSetup, SETUP_KEYS } from "./setup-url.ts";
import type { ContentProblem } from "./types.ts";

export const DECKS_DIR = "decks";
const DECK_KEYS = new Set(["name", "description", "setup"]);

export type DeckParse = { deck: Preset<PracticeData> | null; problems: ContentProblem[] };

function toParam(value: unknown): string | null {
  if (Array.isArray(value)) return value.map((v) => String(v)).join(",");
  if (typeof value === "boolean") return value ? "1" : "0";
  if (typeof value === "string" || typeof value === "number") return String(value);
  return null;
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
