/** Snippet types shared by the content plugin (node) and the app (browser). */
import type { ApiVocab } from "../engine/tokens.ts";
import type { PracticeData, Preset } from "../presets/presets.ts";
import type { RecipeData } from "../practice/recipes.ts";
import type { Concept, PublicConcept } from "./question-types.ts";

export const KINDS = [
  "idiom",
  "gotcha",
  "boilerplate",
  "data-structure",
  "algorithm",
  "pattern",
  "problem",
  "drill",
] as const;
export type Kind = (typeof KINDS)[number];

/**
 * Phase 2.5 syntax drills (docs/sources/python-syntax-drills.md): what you see
 * and what you type. `resolve` is a re-solve-from-blank problem variant.
 */
export const DRILL_TYPES = [
  "write",
  "predict",
  "fix",
  "translate",
  "resolve",
] as const;
export type DrillType = (typeof DRILL_TYPES)[number];
/** drill types a `kind: drill` item may have (resolve is for problems) */
export const DRILL_ITEM_TYPES = ["write", "predict", "fix", "translate"] as const;
/** accepted alternative answers per item, at most */
export const MAX_ALTERNATIVES = 4;

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export type Complexity = { time: string; space: string };
export type LeetCodeRef = { id: number; slug: string };

/** Metadata of one practice unit (file header merged with its item override). */
export type SnippetMeta = {
  title: string;
  kind: Kind;
  topics: string[];
  patterns: string[];
  structures: string[];
  difficulty: Difficulty;
  sources: string[];
  tags: string[];
  leetcode: LeetCodeRef | null;
  complexity: Complexity | null;
  prompt: string | null;
  notes: string | null;
  variantOf: string | null;
  related: string[];
};

/** One practice unit, as both parsers (TS and Python) produce it. */
export type Snippet = SnippetMeta & {
  /** unit id: file id, or `${fileId}.${itemId}` for multi-item files */
  id: string;
  fileId: string;
  itemId: string | null;
  /** first folder under content/ */
  category: string;
  /** folder path under content/, posix */
  path: string;
  /** file path under content/, posix */
  file: string;
  /** read-only lines shown before typing ("" if none) */
  prefill: string;
  /** the normalised text to type (§4.1) */
  target: string;
  typedLines: number;
  /** characters of target (code points, newlines included) */
  chars: number;
  /** chars minus leading indentation */
  effectiveChars: number;
  hasPrefill: boolean;
  /** sha256(prefill + "\0" + target), hex */
  hash: string;
  /** 1-based file line of the first typed line */
  startLine: number;
  /** authored cloze blanks (P2-3): substrings from the `blanks:` header that occur in the target */
  blanks?: string[];
  /** authored cloze blanks: target lines marked `# @blank` (0-based) */
  blankLines?: number[];
  // ---- Phase 2.5 drills: both parsers always set them (null/[]/false when
  // unused); optional here so older fixtures and tests stay valid ----
  /** drill type (`kind: drill` items, and `resolve` problem variants) */
  drillType?: DrillType | null;
  /** recall-first: `kind: drill`, or a `recall: true` header (fade 3 from the first attempt) */
  recall?: boolean;
  /** other accepted answers (normalised like the target), in file order */
  alternatives?: string[];
  /** the expected value, as Python's repr prints it */
  expect?: string | null;
  /** the exact text the answer prints */
  expectStdout?: string | null;
  /** a Python boolean expression that holds after the answer */
  check?: string | null;
  /** the file's title (a drill file's title names its set) */
  fileTitle?: string;
  /** question track S5: techniques a solution from blank must use / must not use */
  requires?: string[];
  forbids?: string[];
};

/** A snippet in the live index, with fields only the indexer knows. */
export type IndexedSnippet = Snippet & {
  /** curriculum order: file path order, then item order */
  order: number;
  /** file modified time, ms */
  mtime: number;
  /** absolute file path with forward slashes (for vscode://file/ links) */
  absPath: string;
};

export type ContentProblem = { file: string; line: number; message: string };

/** A curated problem list (content/_lists/*.yaml): names and slugs only. */
export type ProblemList = {
  name: string;
  title: string;
  source: string;
  retrieved: string;
  problems: { id: number; slug: string; name: string }[];
};

export type ContentIndex = {
  snippets: IndexedSnippet[];
  /** stdlib API vocabulary (content/_api.yaml) for token classification */
  api: ApiVocab;
  /** NeetCode 150, Blind 75, Grind 75 (content/_lists/) */
  lists: ProblemList[];
  /** file-based practice presets from content/decks/*.yaml */
  decks: Preset<PracticeData>[];
  /** file-based recipes from content/decks/*.yaml (`type: recipe`, P2-6) */
  recipes?: Preset<RecipeData>[];
  /** question track: concepts and their questions (client: public view, no grading specs) */
  concepts?: PublicConcept[];
  /** S6: old drill item id -> question id (content/questions/_migration.yaml) */
  migration?: Record<string, string>;
  problems: ContentProblem[];
  builtAt: number;
};

/** The index the server keeps: concepts with their grading specs. */
export type ServerContentIndex = Omit<ContentIndex, "concepts"> & { concepts: Concept[] };

export type Vocab = {
  kind: string[];
  categories: Record<string, string>;
  topics: string[];
  patterns: string[];
  structures: string[];
  sources: string[];
  /** question track: patterns easily mistaken for each other (pattern question distractors) */
  confusable?: Record<string, string[]>;
};
