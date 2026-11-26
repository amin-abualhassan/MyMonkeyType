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
import type {
  ContentIndex,
  ContentProblem,
  IndexedSnippet,
  Snippet,
  Vocab,
} from "./types.ts";

export const VOCAB_FILE = "_vocab.yaml";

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
  };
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

export function buildIndex(contentDir: string): ContentIndex {
  const problems: ContentProblem[] = [];
  let vocab: Vocab;
  try {
    vocab = loadVocab(contentDir);
  } catch (ex) {
    return {
      snippets: [],
      decks: [],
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

  const decks = loadDecks(contentDir, problems);
  return { snippets, decks, problems, builtAt: Date.now() };
}

/** content/decks/*.yaml -> practice presets; broken decks become problems. */
export function loadDecks(contentDir: string, problems: ContentProblem[]): Preset<PracticeData>[] {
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
      const { deck, problems: found } = parseDeck(readFileSync(path.join(dir, f), "utf8"), rel);
      problems.push(...found);
      if (deck && decks.some((d) => d.id === deck.id)) {
        problems.push({ file: rel, line: 1, message: `deck id '${deck.id}' is used twice` });
      } else if (deck) decks.push(deck);
    } catch (ex) {
      problems.push({ file: rel, line: 1, message: `cannot read deck: ${(ex as Error).message}` });
    }
  }
  return decks;
}
