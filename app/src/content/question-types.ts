/**
 * Question track content model (S2): concepts and their questions, as both
 * parsers produce them (app/src/content/questions.ts, tools/questions.py,
 * cross-checked on every file). Keys are camelCase; every question carries
 * every key (null / [] / false when unused), so the two parsers can be
 * compared field by field.
 *
 * The server keeps the full concepts (grading specs included); the client's
 * content index gets `publicConcept()` of each: the client never holds or
 * sends a grading spec (S1.2).
 */

export const QUESTION_TYPES = [
  "write",
  "predict",
  "choice",
  "fill",
  "fix",
  "parsons",
  "trace",
  "pattern",
  "complexity",
] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

/** answered by producing code (S2.2; production types for the 50% target) */
export const PRODUCTION_TYPES: readonly QuestionType[] = ["write", "fill", "fix", "parsons"];
/** recognition types (the learning flow's first question) */
export const RECOGNITION_TYPES: readonly QuestionType[] = ["choice", "predict", "pattern"];
/** graded by running code */
export const CODE_TYPES: readonly QuestionType[] = ["write", "fill", "fix", "parsons"];
/** reserved for later (S2.2): parsed as an error until it is built */
export const RESERVED_TYPES = ["breakit"] as const;

export const ANSWER_KINDS = ["value", "stdout", "exception"] as const;
export type AnswerKind = (typeof ANSWER_KINDS)[number];

/** the Big-O chips (S2.2), in rows of at most 9; mirrors tools/grader/grader.py */
export const COMPLEXITY_FAMILIES: Record<string, readonly string[]> = {
  n: ["O(1)", "O(log n)", "O(n)", "O(n log n)", "O(n²)", "O(n³)", "O(2ⁿ)", "O(n·2ⁿ)", "O(n!)"],
  k: ["O(1)", "O(k)", "O(log k)", "O(n)", "O(n + k)", "O(n log k)", "O(k log n)", "O(n·k)", "O(n log n)"],
  mn: [
    "O(1)",
    "O(m + n)",
    "O(min(m, n))",
    "O(m·n)",
    "O(m·n·k)",
    "O(m log n)",
    "O(m·n log(m·n))",
    "O(n)",
    "O(n²)",
  ],
  graph: ["O(1)", "O(V)", "O(E)", "O(V + E)", "O((V + E) log V)", "O(E log E)", "O(V²)", "O(V·E)", "O(V³)"],
  len: ["O(1)", "O(L)", "O(n·L)", "O(n·L²)", "O(n·L log L)", "O(n²·L)", "O(n)", "O(n log n)", "O(n²)"],
  tree: ["O(1)", "O(log n)", "O(h)", "O(n)", "O(h + k)", "O(n·h)", "O(n log n)", "O(w)", "O(n²)"],
  misc: ["O(1)", "O(log n)", "O(√n)", "O(n)", "O(n log log n)", "O(n√n)", "O(n log n)", "O(log² n)", "O(n²)"],
};
export const COMPLEXITIES: readonly string[] = [...new Set(Object.values(COMPLEXITY_FAMILIES).flat())];

/** The chips a complexity row shows for a correct value. */
export function complexityRow(value: string): string[] {
  for (const row of Object.values(COMPLEXITY_FAMILIES)) if (row.includes(value)) return [...row];
  return [value];
}

export type ChoiceOption = {
  text: string | null;
  code: string | null;
  correct: boolean;
  why: string | null;
};

export type PatternOption = { pattern: string; correct: boolean; why: string | null };

export type BlankSpec = { requires: string[]; forbids: string[]; exact: boolean };

export type Distractor = { code: string; why: string };

/** The grading part of a question (server only). */
export type GradingSpec = {
  expect: string | null;
  expectStdout: string | null;
  check: string | null;
  tests: string | null;
  requires: string[];
  forbids: string[];
  verify: { expect: string | null; expectStdout: string | null; check: string | null } | null;
};

export type Question = GradingSpec & {
  /** `${conceptId}.${qid}` */
  id: string;
  qid: string;
  conceptId: string;
  type: QuestionType;
  prompt: string | null;
  difficulty: "easy" | "medium" | "hard";
  tags: string[];
  notes: string | null;
  /** hidden code run first (the concept's preamble) */
  preamble: string;
  /** shown locked above the answer ("" if none) */
  setup: string;
  /** standard answer: code (write, fix, parsons), a literal / text / exception name (predict, trace) */
  answer: string | null;
  buggy: string | null;
  symptom: string | null;
  code: string | null;
  approach: string | null;
  answerKind: AnswerKind | null;
  ask: string | null;
  hit: number | null;
  template: string | null;
  blanks: BlankSpec[] | null;
  distractors: Distractor[];
  indent: "given" | "user" | null;
  options: ChoiceOption[] | PatternOption[] | null;
  multi: boolean;
  /** pattern: acceptable answers */
  patterns: string[];
  time: string | null;
  space: string | null;
  timeOptions: string[];
  spaceOptions: string[];
  /** a snippet unit this question practises (Save my version feeds its alternatives) */
  snippet: string | null;
  /** 1-based line of the question in its file */
  line: number;
};

export type Concept = {
  id: string;
  title: string;
  topic: string;
  tags: string[];
  difficulty: "easy" | "medium" | "hard";
  notes: string;
  related: string[];
  preamble: string;
  /** snippet units the concept is about */
  snippets: string[];
  /** file path under content/, posix */
  file: string;
  /** folder path under content/questions/, posix ("" at the top) */
  path: string;
  questions: Question[];
};

/** Grading spec keys stripped from the client's index. */
export const SPEC_KEYS = [
  "expect",
  "expectStdout",
  "check",
  "tests",
  "requires",
  "forbids",
  "verify",
  "preamble",
] as const;

export type PublicQuestion = Omit<Question, (typeof SPEC_KEYS)[number]> & {
  /** the spec names techniques the prompt may mention ("use .get"); optional so the server's full index is also a valid client index */
  hasRequires?: boolean;
};
export type PublicConcept = Omit<Concept, "questions" | "preamble"> & { questions: PublicQuestion[] };

export function publicQuestion(q: Question): PublicQuestion {
  const {
    expect: _e,
    expectStdout: _o,
    check: _c,
    tests: _t,
    requires,
    forbids: _f,
    verify: _v,
    preamble: _p,
    blanks,
    ...rest
  } = q;
  // per-blank requires / forbids / exact are grading specs too (review)
  return {
    ...rest,
    blanks: blanks ? blanks.map(() => ({ requires: [], forbids: [], exact: false })) : null,
    hasRequires: requires.length > 0 || !!blanks?.some((b) => b.requires.length > 0),
  };
}

export function publicConcept(c: Concept): PublicConcept {
  const { questions, preamble: _p, ...rest } = c;
  return { ...rest, questions: questions.map(publicQuestion) };
}

/** Lines a parsons question shows, in canonical order (mirrors grader.parsons_lines). */
export type ParsonsLine = { code: string; indent: number; distractor: boolean; why: string | null };

export function parsonsLines(q: Pick<Question, "answer" | "distractors">): ParsonsLine[] {
  const out: ParsonsLine[] = [];
  for (const line of (q.answer ?? "").split("\n")) {
    if (!line.trim()) continue;
    const stripped = line.replace(/^ +/, "");
    out.push({
      code: stripped,
      indent: Math.floor((line.length - stripped.length) / 4),
      distractor: false,
      why: null,
    });
  }
  for (const d of q.distractors) out.push({ code: d.code.trim(), indent: 0, distractor: true, why: d.why });
  return out;
}

/** A fill template's locked text and standard fillers (mirrors grader.template_parts). */
export function templateParts(template: string): { texts: string[]; fillers: string[] } {
  const texts: string[] = [];
  const fillers: string[] = [];
  const re = /\{\{(.*?)\}\}/g;
  let pos = 0;
  for (let m = re.exec(template); m; m = re.exec(template)) {
    texts.push(template.slice(pos, m.index));
    fillers.push(m[1]!);
    pos = m.index + m[0].length;
  }
  texts.push(template.slice(pos));
  return { texts, fillers };
}
