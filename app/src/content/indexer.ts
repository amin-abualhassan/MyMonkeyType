/**
 * Builds the live content index from content/ (node side; used by the
 * content plugin and tests). Never throws: every failure becomes a
 * ContentProblem and the broken file is left out.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import { DECKS_DIR, parseDeck } from "./decks.ts";
import { parseSnippetFile } from "./parser.ts";
import type { PracticeData, Preset } from "../presets/presets.ts";
import { CONCEPT_REVIEW_RECIPE, type RecipeData } from "../practice/recipes.ts";
import type { ApiVocab } from "../engine/tokens.ts";
import { publicConcept } from "./question-types.ts";
import { loadConcepts, loadMigration } from "./questions.ts";
import type {
  ContentIndex,
  ContentProblem,
  ServerContentIndex,
  ProblemList,
  IndexedSnippet,
  Snippet,
  Vocab,
} from "./types.ts";

export const VOCAB_FILE = "_vocab.yaml";
export const API_FILE = "_api.yaml";
export const LISTS_DIR = "_lists";

/** All snippet files under contentDir, as sorted posix paths relative to it. */
export function listSnippetFiles(contentDir: string): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || entry.name === "__pycache__") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".py")) {
        out.push(path.relative(contentDir, full).split(path.sep).join("/"));
      }
    }
  };
  walk(contentDir);
  return out.sort();
}

export function loadVocab(contentDir: string): Vocab {
  const raw = parseYaml(
    readFileSync(path.join(contentDir, VOCAB_FILE), "utf8"),
  ) as Partial<Vocab> | null;
  const list = (v: unknown) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  return {
    kind: list(raw?.kind),
    categories:
      raw?.categories && typeof raw.categories === "object"
        ? (raw.categories as Record<string, string>)
        : {},
    topics: list(raw?.topics),
    patterns: list(raw?.patterns),
    structures: list(raw?.structures),
    sources: list(raw?.sources),
    confusable: confusableMap((raw as Record<string, unknown> | null)?.["confusable"]),
  };
}

/** _vocab.yaml `confusable`: pattern -> patterns easily mistaken for it. */
function confusableMap(v: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return out;
  for (const [k, list] of Object.entries(v as Record<string, unknown>)) {
    if (Array.isArray(list)) out[k] = list.filter((x): x is string => typeof x === "string");
  }
  return out;
}

/**
 * Repo-wide checks: unique ids, and variant_of / related pointing at known
 * ids. Returns the problems; offending files are dropped by the caller.
 */
export function crossCheck(units: Snippet[]): ContentProblem[] {
  const problems: ContentProblem[] = [];
  const owner = new Map<string, string>();
  const claim = (id: string, file: string) => {
    const prev = owner.get(id);
    if (prev !== undefined && prev !== file) {
      problems.push({ file, line: 1, message: `id '${id}' is already used by ${prev}` });
    } else owner.set(id, file);
  };
  const fileIds = new Map<string, string>();
  for (const u of units) {
    if (!fileIds.has(u.file)) {
      fileIds.set(u.file, u.fileId);
      claim(u.fileId, u.file);
    }
    if (u.itemId !== null) claim(u.id, u.file);
  }
  const known = new Set(owner.keys());
  for (const u of units) {
    for (const ref of [u.variantOf, ...u.related]) {
      if (ref !== null && !known.has(ref)) {
        problems.push({ file: u.file, line: 1, message: `'${u.id}' refers to unknown id '${ref}'` });
      }
    }
  }
  return problems;
}

/** What the client gets: concepts without their grading specs (S1.2). */
export function clientIndex(index: ServerContentIndex): ContentIndex {
  return { ...index, concepts: index.concepts.map(publicConcept) };
}

export function buildIndex(contentDir: string): ServerContentIndex {
  const problems: ContentProblem[] = [];
  let vocab: Vocab;
  try {
    vocab = loadVocab(contentDir);
  } catch (ex) {
    return {
      snippets: [],
      api: { modules: {}, methods: [] },
      lists: [],
      decks: [],
      concepts: [],
      problems: [{ file: VOCAB_FILE, line: 1, message: `cannot read vocabulary: ${(ex as Error).message}` }],
      builtAt: Date.now(),
    };
  }

  let files: string[] = [];
  try {
    files = listSnippetFiles(contentDir);
  } catch (ex) {
    problems.push({ file: ".", line: 1, message: `cannot list content: ${(ex as Error).message}` });
  }

  const parsed: { snippet: Snippet; mtime: number; absPath: string }[] = [];
  for (const file of files) {
    const abs = path.join(contentDir, file);
    try {
      const result = parseSnippetFile(readFileSync(abs, "utf8"), file, vocab);
      problems.push(...result.errors);
      const mtime = statSync(abs).mtimeMs;
      const absPath = abs.split(path.sep).join("/");
      for (const snippet of result.units) parsed.push({ snippet, mtime, absPath });
    } catch (ex) {
      problems.push({ file, line: 1, message: `cannot parse: ${(ex as Error).message}` });
    }
  }

  const cross = crossCheck(parsed.map((p) => p.snippet));
  problems.push(...cross);
  const broken = new Set(cross.map((p) => p.file));
  const snippets: IndexedSnippet[] = parsed
    .filter((p) => !broken.has(p.snippet.file))
    .map((p, order) => ({ ...p.snippet, order, mtime: p.mtime, absPath: p.absPath }));

  const recipes: Preset<RecipeData>[] = [];
  const decks = loadDecks(contentDir, problems, recipes);
  const api = loadApi(contentDir, problems);
  const lists = loadLists(contentDir, problems);
  // the Syntax drills recipe (Phase 2.5) is listed with the file recipes
  // S7: Syntax drills is retired (its id redirects to Concept review)
  const listed = [CONCEPT_REVIEW_RECIPE];
  const allRecipes = [...listed, ...recipes.filter((r) => !listed.some((l) => l.id === r.id))];
  const concepts = loadConcepts(contentDir, vocab, snippets, problems);
  const migration = loadMigration(contentDir, concepts, problems);
  return { snippets, api, lists, decks, recipes: allRecipes, concepts, migration, problems, builtAt: Date.now() };
}

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

/** content/_api.yaml (P2-1.2); a missing or broken file means an empty vocabulary. */
export function loadApi(contentDir: string, problems: ContentProblem[] = []): ApiVocab {
  let raw: { modules?: unknown; methods?: unknown } | null;
  try {
    raw = parseYaml(readFileSync(path.join(contentDir, API_FILE), "utf8")) as typeof raw;
  } catch (ex) {
    if ((ex as NodeJS.ErrnoException).code !== "ENOENT") {
      problems.push({ file: API_FILE, line: 1, message: `cannot read: ${(ex as Error).message}` });
    }
    return { modules: {}, methods: [] };
  }
  const modules: Record<string, string[]> = {};
  if (raw?.modules && typeof raw.modules === "object") {
    for (const [k, v] of Object.entries(raw.modules)) modules[k] = strings(v);
  }
  return { modules, methods: strings(raw?.methods) };
}

/** content/_lists/*.yaml: the problem lists (names and slugs). */
export function loadLists(contentDir: string, problems: ContentProblem[] = []): ProblemList[] {
  const dir = path.join(contentDir, LISTS_DIR);
  let files: string[];
  try {
    files = readdirSync(dir).filter((f) => /.ya?ml$/.test(f)).sort();
  } catch {
    return [];
  }
  const out: ProblemList[] = [];
  for (const f of files) {
    try {
      const raw = parseYaml(readFileSync(path.join(dir, f), "utf8")) as Record<string, unknown> | null;
      const items = Array.isArray(raw?.["problems"]) ? (raw["problems"] as Record<string, unknown>[]) : [];
      out.push({
        name: String(raw?.["name"] ?? f.replace(/.ya?ml$/, "")),
        title: String(raw?.["title"] ?? raw?.["name"] ?? f),
        source: String(raw?.["source"] ?? ""),
        retrieved: String(raw?.["retrieved"] ?? ""),
        problems: items.map((p) => ({
          id: Number(p["id"]),
          slug: String(p["slug"]),
          name: String(p["name"]),
        })),
      });
    } catch (ex) {
      problems.push({ file: `${LISTS_DIR}/${f}`, line: 1, message: `cannot read: ${(ex as Error).message}` });
    }
  }
  return out;
}

/** content/decks/*.yaml -> practice presets; broken decks become problems. */
export function loadDecks(
  contentDir: string,
  problems: ContentProblem[],
  recipes: Preset<RecipeData>[] = [],
): Preset<PracticeData>[] {
  const dir = path.join(contentDir, DECKS_DIR);
  let files: string[];
  try {
    files = readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)).sort();
  } catch {
    return [];
  }
  const decks: Preset<PracticeData>[] = [];
  for (const f of files) {
    const rel = `${DECKS_DIR}/${f}`;
    try {
      const { deck, recipe, problems: found } = parseDeck(readFileSync(path.join(dir, f), "utf8"), rel);
      problems.push(...found);
      if (recipe) {
        if (recipes.some((r) => r.id === recipe.id))
          problems.push({ file: rel, line: 1, message: `recipe id '${recipe.id}' is used twice` });
        else recipes.push(recipe);
      }
      if (deck && decks.some((d) => d.id === deck.id)) {
        problems.push({ file: rel, line: 1, message: `deck id '${deck.id}' is used twice` });
      } else if (deck) decks.push(deck);
    } catch (ex) {
      problems.push({ file: rel, line: 1, message: `cannot read deck: ${(ex as Error).message}` });
    }
  }
  return decks;
}
