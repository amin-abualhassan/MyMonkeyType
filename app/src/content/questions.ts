/**
 * Concept files (question track S2.1): `content/questions/**\/*.yaml`, one
 * concept with several questions per file. Strict: unknown keys, missing
 * fields and wrong types are errors, and a file with any error is left out
 * (and listed under "content problems").
 *
 * Mirrored rule for rule (and message for message) by tools/questions.py;
 * tests/questions-crosscheck.test.ts compares both on every file and on the
 * malformed fixtures. Change both together. Format: docs/QUESTION_FORMAT.md.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseDocument, isSeq } from "yaml";
import { z } from "zod";
import {
  ANSWER_KINDS,
  COMPLEXITIES,
  QUESTION_TYPES,
  complexityRow,
  templateParts,
  type BlankSpec,
  type ChoiceOption,
  type Concept,
  type PatternOption,
  type Question,
  type QuestionType,
} from "./question-types.ts";
import type { ContentProblem, Snippet, Vocab } from "./types.ts";

export const QUESTIONS_DIR = "questions";
/** content/questions/_migration.yaml: old drill ids -> question ids (S6) */
export const MIGRATION_FILE = "_migration.yaml";
/** the order new concepts come in: folders under content/questions/ */
export const CURRICULUM_FILE = "_curriculum.yaml";

const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)*$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HERE_RE = /^[ \t]*# @here[ \t]*$/gm;
const TEST_FN_RE = /^def test_\w*\s*\(/m;
const DIFFICULTIES = ["easy", "medium", "hard"] as const;

const CONCEPT_KEYS = [
  "id",
  "title",
  "topic",
  "tags",
  "difficulty",
  "notes",
  "related",
  "preamble",
  "snippets",
  "questions",
];
const COMMON_KEYS = ["id", "type", "prompt", "difficulty", "tags", "notes", "setup", "snippet"];
const SPEC_KEYS = ["expect", "expect_stdout", "check", "tests", "requires", "forbids"];
const TYPE_KEYS: Record<QuestionType, string[]> = {
  write: [...SPEC_KEYS, "answer"],
  fix: [...SPEC_KEYS, "answer", "buggy", "symptom"],
  fill: [...SPEC_KEYS, "template", "blanks"],
  parsons: [...SPEC_KEYS, "answer", "distractors", "indent"],
  predict: ["code", "answer", "answer_kind"],
  trace: ["code", "ask", "hit", "answer"],
  choice: ["options", "multi", "verify"],
  pattern: ["answer", "distractors"],
  complexity: ["code", "approach", "time", "space"],
};
/** a prompt is required on these (predict / trace / complexity / fix have a default or a symptom) */
const PROMPT_REQUIRED: readonly QuestionType[] = ["write", "fill", "parsons", "choice", "pattern"];

type Raw = Record<string, unknown>;
type Err = (line: number, message: string) => void;

const isObj = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === "string";
const isStrList = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string" && x !== "");
/** integers only: YAML floats print differently in JS and Python */
const isInt = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v);

const zStrList = z.array(z.string().min(1));

/**
 * YAML 1.1 as PyYAML reads it: `y`, `Y`, `n` and `N` are strings there,
 * booleans in the yaml library's 1.1 schema (found by the cross-check).
 */
type Tag = { tag: string; test?: RegExp };
const PY_BOOL: Record<string, RegExp> = {
  true: /^(?:[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
  false: /^(?:[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
};
function pyYamlTags(tags: Tag[]): Tag[] {
  return tags.map((t) => {
    if (t.tag !== "tag:yaml.org,2002:bool" || !t.test) return t;
    const isTrue = t.test.test("yes");
    return { ...t, test: isTrue ? PY_BOOL["true"]! : PY_BOOL["false"]! };
  });
}

/** Code fields: trailing whitespace dropped. */
const code = (v: string) => v.replace(/\s+$/, "");

export function lineAt(text: string, offset: number): number {
  let n = 1;
  for (let i = 0; i < offset && i < text.length; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}

export type ConceptParse = { concept: Concept | null; errors: ContentProblem[] };

/** Parses one concept file; `concept` is null when there is any error. */
export function parseConceptFile(
  text: string,
  file: string,
  vocab: Pick<Vocab, "topics" | "patterns"> & { confusable?: Record<string, string[]> },
): ConceptParse {
  const errors: ContentProblem[] = [];
  const err: Err = (line, message) => errors.push({ file, line, message });
  const doc = parseDocument(text, {
    version: "1.1",
    uniqueKeys: true,
    prettyErrors: false,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the yaml library's tag type is not exported for 1.1 tags
    customTags: pyYamlTags as any,
  });
  if (doc.errors.length) {
    err(1, `not valid YAML: ${doc.errors[0]!.message.split("\n")[0]}`);
    return { concept: null, errors };
  }
  const raw = doc.toJS() as unknown;
  if (!isObj(raw)) {
    err(1, "a concept file is a YAML mapping");
    return { concept: null, errors };
  }
  const qNode = doc.get("questions", true);
  const qLines: number[] =
    isSeq(qNode) && qNode.items.every((n) => n && typeof n === "object" && "range" in n)
      ? qNode.items.map((n) => lineAt(text, (n as { range: [number, number, number] }).range[0]))
      : [];

  for (const k of Object.keys(raw)) if (!CONCEPT_KEYS.includes(k)) err(1, `unknown key '${k}'`);
  const id = raw["id"];
  if (!isStr(id) || !ID_RE.test(id)) err(1, "id must be dotted lowercase-kebab (py.heapq.max-heap)");
  if (!isStr(raw["title"]) || raw["title"].trim() === "") err(1, "title is required");
  const topic = raw["topic"];
  if (!isStr(topic)) err(1, "topic is required");
  else if (!vocab.topics.includes(topic)) err(1, `topic '${topic}' is not in _vocab.yaml`);
  if (raw["tags"] !== undefined && !isStrList(raw["tags"])) err(1, "tags must be a list of strings");
  if (!DIFFICULTIES.includes(raw["difficulty"] as never)) err(1, "difficulty must be easy, medium or hard");
  if (!isStr(raw["notes"]) || raw["notes"].trim() === "") err(1, "notes are required (1-2 lines on the concept)");
  if (raw["related"] !== undefined && !isStrList(raw["related"])) err(1, "related must be a list of concept ids");
  if (raw["preamble"] !== undefined && !isStr(raw["preamble"])) err(1, "preamble must be code (a string)");
  if (raw["snippets"] !== undefined && !isStrList(raw["snippets"])) err(1, "snippets must be a list of snippet ids");
  const rawQs = raw["questions"];
  if (!Array.isArray(rawQs) || rawQs.length === 0) {
    err(1, "questions must be a non-empty list");
    return { concept: null, errors };
  }

  const conceptId = isStr(id) ? id : "";
  const conceptDiff = DIFFICULTIES.includes(raw["difficulty"] as never)
    ? (raw["difficulty"] as Question["difficulty"])
    : "medium";
  const preamble = isStr(raw["preamble"]) ? code(raw["preamble"]) : "";
  const seen = new Set<string>();
  const questions: Question[] = [];
  rawQs.forEach((rq, i) => {
    const line = qLines[i] ?? 1;
    const q = parseQuestion(rq, line, err, { conceptId, conceptDiff, preamble, vocab });
    if (!q) return;
    if (seen.has(q.qid)) err(line, `question id '${q.qid}' is used twice`);
    seen.add(q.qid);
    questions.push(q);
  });

  const types = new Set(questions.map((q) => q.type));
  if (questions.length < 3 || types.size < 2)
    err(1, "a concept needs at least 3 questions in at least 2 types");
  if (errors.length) return { concept: null, errors };
  const rel = file.split("/");
  const concept: Concept = {
    id: conceptId,
    title: (raw["title"] as string).trim(),
    topic: topic as string,
    tags: (raw["tags"] as string[] | undefined) ?? [],
    difficulty: conceptDiff,
    notes: (raw["notes"] as string).trim(),
    related: (raw["related"] as string[] | undefined) ?? [],
    preamble,
    snippets: (raw["snippets"] as string[] | undefined) ?? [],
    file,
    path: rel.slice(1, -1).join("/"),
    questions,
  };
  return { concept, errors };
}

type Ctx = {
  conceptId: string;
  conceptDiff: Question["difficulty"];
  preamble: string;
  vocab: Pick<Vocab, "patterns"> & { confusable?: Record<string, string[]> };
};

function specOf(rq: Raw, line: number, err: Err): Pick<
  Question,
  "expect" | "expectStdout" | "check" | "tests" | "requires" | "forbids"
> {
  const expect = rq["expect"];
  let exp: string | null = null;
  if (expect !== undefined) {
    if (isStr(expect) && expect.trim() !== "") exp = expect.trim();
    else if (isInt(expect)) exp = String(expect);
    else err(line, "expect must be a Python literal in a string (or an integer)");
  }
  const out = rq["expect_stdout"];
  if (out !== undefined && !isStr(out)) err(line, "expect_stdout must be text");
  const check = rq["check"];
  if (check !== undefined && (!isStr(check) || check.trim() === "")) err(line, "check must be a Python expression");
  const tests = rq["tests"];
  if (tests !== undefined && (!isStr(tests) || !TEST_FN_RE.test(tests)))
    err(line, "tests must be code with at least one def test_...()");
  for (const k of ["requires", "forbids"]) {
    if (rq[k] !== undefined && !zStrList.safeParse(rq[k]).success)
      err(line, `${k} must be a list of names`);
  }
  return {
    expect: exp,
    expectStdout: isStr(out) ? out : null,
    check: isStr(check) && check.trim() ? check.trim() : null,
    tests: isStr(tests) ? code(tests) : null,
    requires: isStrList(rq["requires"]) ? rq["requires"] : [],
    forbids: isStrList(rq["forbids"]) ? rq["forbids"] : [],
  };
}

function parseQuestion(rq: unknown, line: number, err: Err, ctx: Ctx): Question | null {
  if (!isObj(rq)) {
    err(line, "each question is a mapping");
    return null;
  }
  const qid = rq["id"];
  if (!isStr(qid) || !SLUG_RE.test(qid)) err(line, "question id must be a kebab slug (w1, max-heap)");
  const type = rq["type"];
  if (type === "breakit") {
    err(line, "type 'breakit' is reserved for later");
    return null;
  }
  if (!QUESTION_TYPES.includes(type as never)) {
    err(line, `type must be one of ${QUESTION_TYPES.join(", ")}`);
    return null;
  }
  const t = type as QuestionType;
  const allowed = [...COMMON_KEYS, ...TYPE_KEYS[t]];
  for (const k of Object.keys(rq)) if (!allowed.includes(k)) err(line, `key '${k}' is not allowed on a ${t} question`);

  const prompt = rq["prompt"];
  if (prompt !== undefined && (!isStr(prompt) || prompt.trim() === "")) err(line, "prompt must be text");
  if (prompt === undefined && PROMPT_REQUIRED.includes(t)) err(line, `a ${t} question needs a prompt`);
  const diff = rq["difficulty"];
  if (diff !== undefined && !DIFFICULTIES.includes(diff as never)) err(line, "difficulty must be easy, medium or hard");
  if (rq["tags"] !== undefined && !isStrList(rq["tags"])) err(line, "tags must be a list of strings");
  if (rq["notes"] !== undefined && (!isStr(rq["notes"]) || rq["notes"].trim() === "")) err(line, "notes must be text");
  if (rq["setup"] !== undefined && !isStr(rq["setup"])) err(line, "setup must be code (a string)");
  if (rq["snippet"] !== undefined && (!isStr(rq["snippet"]) || !ID_RE.test(rq["snippet"])))
    err(line, "snippet must be a snippet unit id");

  const q: Question = {
    id: `${ctx.conceptId}.${isStr(qid) ? qid : ""}`,
    qid: isStr(qid) ? qid : "",
    conceptId: ctx.conceptId,
    type: t,
    prompt: isStr(prompt) && prompt.trim() ? prompt.trim() : null,
    difficulty: DIFFICULTIES.includes(diff as never) ? (diff as Question["difficulty"]) : ctx.conceptDiff,
    tags: isStrList(rq["tags"]) ? rq["tags"] : [],
    notes: isStr(rq["notes"]) && rq["notes"].trim() ? rq["notes"].trim() : null,
    preamble: ctx.preamble,
    setup: isStr(rq["setup"]) ? code(rq["setup"]) : "",
    answer: null,
    buggy: null,
    symptom: null,
    code: null,
    approach: null,
    answerKind: null,
    ask: null,
    hit: null,
    template: null,
    blanks: null,
    distractors: [],
    indent: null,
    options: null,
    multi: false,
    patterns: [],
    time: null,
    space: null,
    timeOptions: [],
    spaceOptions: [],
    snippet: isStr(rq["snippet"]) ? rq["snippet"] : null,
    line,
    expect: null,
    expectStdout: null,
    check: null,
    tests: null,
    requires: [],
    forbids: [],
    verify: null,
  };

  const codeField = (key: string, required: boolean): string | null => {
    const v = rq[key];
    if (v === undefined) {
      if (required) err(line, `a ${t} question needs ${key}`);
      return null;
    }
    if (!isStr(v) || v.trim() === "") {
      err(line, `${key} must be code (a non-empty string)`);
      return null;
    }
    return code(v);
  };

  if (t === "write" || t === "fix" || t === "fill" || t === "parsons") {
    Object.assign(q, specOf(rq, line, err));
    if (q.expect === null && q.expectStdout === null && q.check === null && q.tests === null)
      err(line, `a ${t} question needs expect, expect_stdout, check or tests`);
  }
  if (t === "write" || t === "fix" || t === "parsons") q.answer = codeField("answer", true);
  if (t === "fix") {
    q.buggy = codeField("buggy", true);
    const s = rq["symptom"];
    if (!isStr(s) || s.trim() === "") err(line, "a fix question needs symptom (what goes wrong)");
    else q.symptom = s.trim();
  }
  if (t === "fill") {
    q.template = codeField("template", true);
    const n = q.template ? templateParts(q.template).fillers.length : 0;
    if (q.template && n === 0) err(line, "template needs at least one {{blank}}");
    if (q.template && templateParts(q.template).fillers.some((f) => f.trim() === ""))
      err(line, "every {{blank}} needs its standard filler");
    const blanks = rq["blanks"];
    if (blanks !== undefined) {
      if (!Array.isArray(blanks) || blanks.length !== n) err(line, `blanks must list ${n} entr(ies), one per blank`);
      else {
        const out: BlankSpec[] = [];
        for (const b of blanks) {
          if (!isObj(b) || Object.keys(b).some((k) => !["requires", "forbids", "exact"].includes(k))) {
            err(line, "each blank is a mapping of requires / forbids / exact");
            continue;
          }
          if (b["requires"] !== undefined && !isStrList(b["requires"])) err(line, "a blank's requires must be a list");
          if (b["forbids"] !== undefined && !isStrList(b["forbids"])) err(line, "a blank's forbids must be a list");
          if (b["exact"] !== undefined && typeof b["exact"] !== "boolean") err(line, "a blank's exact must be true or false");
          out.push({
            requires: isStrList(b["requires"]) ? b["requires"] : [],
            forbids: isStrList(b["forbids"]) ? b["forbids"] : [],
            exact: b["exact"] === true,
          });
        }
        q.blanks = out;
      }
    }
  }
  if (t === "parsons") {
    const ind = rq["indent"];
    if (ind !== undefined && ind !== "given" && ind !== "user") err(line, "indent must be given or user");
    q.indent = ind === "user" ? "user" : "given";
    const lines = (q.answer ?? "").split("\n").filter((l) => l.trim() !== "");
    if (q.answer !== null && lines.length < 3) err(line, "a parsons answer needs at least 3 lines");
    if (q.answer !== null && lines.some((l) => (l.length - l.trimStart().length) % 4 !== 0))
      err(line, "a parsons answer is indented in steps of 4 spaces");
    const ds = rq["distractors"];
    if (ds !== undefined) {
      if (!Array.isArray(ds)) err(line, "distractors must be a list");
      else
        for (const d of ds) {
          if (!isObj(d) || !isStr(d["code"]) || d["code"].trim() === "" || !isStr(d["why"]) || d["why"].trim() === "" || Object.keys(d).some((k) => k !== "code" && k !== "why")) {
            err(line, "each distractor needs code and why");
            continue;
          }
          q.distractors.push({ code: (d["code"] as string).trim(), why: (d["why"] as string).trim() });
        }
    }
  }
  if (t === "predict" || t === "trace") {
    q.code = codeField("code", true);
    const a = rq["answer"];
    if (a === undefined) err(line, `a ${t} question needs answer`);
    else if (isStr(a) && a.trim() !== "") q.answer = t === "predict" && rq["answer_kind"] === "stdout" ? a : a.trim();
    else if (isInt(a)) q.answer = String(a);
    else err(line, "answer must be text (a Python literal, the printed text or an exception name) or an integer");
  }
  if (t === "predict") {
    const k = rq["answer_kind"];
    if (k !== undefined && !ANSWER_KINDS.includes(k as never)) err(line, "answer_kind must be value, stdout or exception");
    q.answerKind = ANSWER_KINDS.includes(k as never) ? (k as Question["answerKind"]) : "value";
  }
  if (t === "trace") {
    const ask = rq["ask"];
    if (!isStr(ask) || ask.trim() === "") err(line, "a trace question needs ask (an expression)");
    else q.ask = ask.trim();
    const hit = rq["hit"];
    if (hit !== undefined && (!isInt(hit) || hit < 1)) err(line, "hit must be a whole number from 1");
    q.hit = isInt(hit) && hit >= 1 ? hit : 1;
    const marks = q.code ? (q.code.match(HERE_RE) ?? []).length : 0;
    if (q.code && marks !== 1) err(line, `trace code needs exactly one '# @here' line (found ${marks})`);
  }
  if (t === "choice") {
    const multi = rq["multi"];
    if (multi !== undefined && typeof multi !== "boolean") err(line, "multi must be true or false");
    q.multi = multi === true;
    const opts = rq["options"];
    if (!Array.isArray(opts) || opts.length < 3 || opts.length > 5) err(line, "a choice question needs 3-5 options");
    else {
      const out: ChoiceOption[] = [];
      for (const o of opts) {
        if (!isObj(o) || Object.keys(o).some((k) => !["text", "code", "correct", "why"].includes(k))) {
          err(line, "each option is a mapping of text or code, correct, why");
          continue;
        }
        const hasText = isStr(o["text"]) && o["text"].trim() !== "";
        const hasCode = isStr(o["code"]) && o["code"].trim() !== "";
        if (hasText === hasCode) err(line, "each option has exactly one of text or code");
        if (o["correct"] !== undefined && typeof o["correct"] !== "boolean") err(line, "an option's correct must be true or false");
        if (o["why"] !== undefined && (!isStr(o["why"]) || o["why"].trim() === "")) err(line, "an option's why must be text");
        const correct = o["correct"] === true;
        if (!correct && !(isStr(o["why"]) && o["why"].trim())) err(line, "every wrong option needs a why");
        out.push({
          text: hasText ? (o["text"] as string).trim() : null,
          code: hasCode ? code(o["code"] as string) : null,
          correct,
          why: isStr(o["why"]) && o["why"].trim() ? o["why"].trim() : null,
        });
      }
      const nCorrect = out.filter((o) => o.correct).length;
      if (!q.multi && nCorrect !== 1) err(line, "a single-answer choice question has exactly one correct option");
      if (q.multi && (nCorrect < 1 || nCorrect === out.length)) err(line, "a multi-select question needs correct and wrong options");
      q.options = out;
    }
    const v = rq["verify"];
    if (v !== undefined) {
      if (!isObj(v) || Object.keys(v).some((k) => !["expect", "expect_stdout", "check"].includes(k))) {
        err(line, "verify is a mapping of expect / expect_stdout / check");
      } else {
        const spec = specOf(v, line, err);
        if (spec.expect === null && spec.expectStdout === null && spec.check === null)
          err(line, "verify needs expect, expect_stdout or check");
        q.verify = { expect: spec.expect, expectStdout: spec.expectStdout, check: spec.check };
      }
    }
  }
  if (t === "pattern") {
    const a = rq["answer"];
    const answers = isStr(a) ? [a] : isStrList(a) ? a : null;
    if (!answers || answers.length === 0) err(line, "a pattern question needs answer (a pattern or a list)");
    for (const p of answers ?? [])
      if (!ctx.vocab.patterns.includes(p)) err(line, `pattern '${p}' is not in _vocab.yaml`);
    q.patterns = answers ?? [];
    const ds = rq["distractors"];
    const opts: PatternOption[] = answers && answers.length ? [{ pattern: answers[0]!, correct: true, why: null }] : [];
    let withWhy = 0;
    if (ds !== undefined && !Array.isArray(ds)) err(line, "distractors must be a list");
    for (const d of Array.isArray(ds) ? ds : []) {
      if (!isObj(d) || !isStr(d["pattern"]) || Object.keys(d).some((k) => k !== "pattern" && k !== "why")) {
        err(line, "each distractor needs a pattern (and a why)");
        continue;
      }
      const p = d["pattern"];
      if (!ctx.vocab.patterns.includes(p)) err(line, `pattern '${p}' is not in _vocab.yaml`);
      if ((answers ?? []).includes(p)) err(line, `distractor '${p}' is also an answer`);
      if (opts.some((o) => o.pattern === p)) err(line, `distractor '${p}' is listed twice`);
      const why = isStr(d["why"]) && d["why"].trim() ? d["why"].trim() : null;
      if (d["why"] !== undefined && why === null) err(line, "a distractor's why must be text");
      if (why) withWhy++;
      opts.push({ pattern: p, correct: false, why });
    }
    if (withWhy === 0) err(line, "a pattern question needs at least one distractor with a why");
    const fill = (answers && ctx.vocab.confusable?.[answers[0]!]) || [];
    for (const p of fill) {
      if (opts.length >= 4) break;
      if (opts.some((o) => o.pattern === p) || (answers ?? []).includes(p)) continue;
      opts.push({ pattern: p, correct: false, why: null });
    }
    if (opts.length > 4) err(line, "a pattern question shows 4 options: at most 3 distractors");
    else if (opts.length < 4 && answers && answers.length)
      err(line, `a pattern question shows 4 options: add ${4 - opts.length} distractor(s) (or confusable patterns in _vocab.yaml)`);
    q.options = opts;
  }
  if (t === "complexity") {
    const c = rq["code"];
    const ap = rq["approach"];
    const hasCode = isStr(c) && c.trim() !== "";
    const hasAp = isStr(ap) && ap.trim() !== "";
    if (hasCode === hasAp) err(line, "a complexity question has exactly one of code or approach");
    if (c !== undefined && !hasCode) err(line, "code must be code (a non-empty string)");
    if (ap !== undefined && !hasAp) err(line, "approach must be text");
    q.code = hasCode ? code(c as string) : null;
    q.approach = hasAp ? (ap as string).trim() : null;
    for (const k of ["time", "space"] as const) {
      const v = rq[k];
      if (!isStr(v)) err(line, `a complexity question needs ${k}`);
      else if (!COMPLEXITIES.includes(v)) err(line, `${k} '${v}' is not a canonical complexity`);
      else q[k] = v;
    }
    q.timeOptions = q.time ? complexityRow(q.time) : [];
    q.spaceOptions = q.space ? complexityRow(q.space) : [];
  }
  return q;
}

/**
 * content/questions/_migration.yaml (S6): old drill item id -> question id,
 * so drill attempts count towards the concept cards. Entries pointing at a
 * question that doesn't exist are problems (and left out).
 */
export function loadMigration(
  contentDir: string,
  concepts: readonly Concept[],
  problems: ContentProblem[],
): Record<string, string> {
  const file = `${QUESTIONS_DIR}/${MIGRATION_FILE}`;
  let text: string;
  try {
    text = readFileSync(path.join(contentDir, file), "utf8");
  } catch {
    return {};
  }
  const doc = parseDocument(text, { version: "1.1", uniqueKeys: true });
  if (doc.errors.length) {
    problems.push({ file, line: 1, message: `not valid YAML: ${doc.errors[0]!.message.split("\n")[0]}` });
    return {};
  }
  const raw = doc.toJS() as unknown;
  if (raw === null || raw === undefined) return {};
  if (!isObj(raw)) {
    problems.push({ file, line: 1, message: "the migration table is a mapping of drill id -> question id" });
    return {};
  }
  const known = new Set(concepts.flatMap((c) => c.questions.map((q) => q.id)));
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!isStr(v)) problems.push({ file, line: 1, message: `'${k}' must map to a question id` });
    else if (!known.has(v)) problems.push({ file, line: 1, message: `'${k}' maps to unknown question '${v}'` });
    else out[k] = v;
  }
  return out;
}

/** Concept files under content/questions/ (posix, relative to contentDir), sorted; `_*.yaml` are not concepts. */
export function listConceptFiles(contentDir: string): string[] {
  const root = path.join(contentDir, QUESTIONS_DIR);
  const out: string[] = [];
  const walk = (dir: string) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (e.name.startsWith(".") || e.name.startsWith("_")) continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (/\.ya?ml$/.test(e.name)) out.push(path.relative(contentDir, full).split(path.sep).join("/"));
    }
  };
  walk(root);
  return out.sort();
}

/** Code compared for a snippet link: trailing whitespace per line and at the end dropped. */
export const linkText = (s: string) =>
  s
    .split("\n")
    .map((l) => l.replace(/\s+$/, ""))
    .join("\n")
    .replace(/\s+$/, "");

/**
 * Repo-wide checks: unique concept ids, related and snippet links that
 * exist. `snippetTargets`: every snippet id (units and files) -> the unit's
 * target (null for a file id). A question's `snippet` must be a write or fix
 * question whose standard answer is that unit's code (Save my version feeds
 * the unit's alternatives, so the two must be the same task).
 */
export function crossCheckConcepts(
  concepts: Concept[],
  snippetTargets: ReadonlyMap<string, string | null>,
): ContentProblem[] {
  const snippetIds = snippetTargets;
  const problems: ContentProblem[] = [];
  const owner = new Map<string, string>();
  for (const c of concepts) {
    const prev = owner.get(c.id);
    if (prev !== undefined) problems.push({ file: c.file, line: 1, message: `concept id '${c.id}' is already used by ${prev}` });
    else owner.set(c.id, c.file);
  }
  for (const c of concepts) {
    for (const r of c.related)
      if (!owner.has(r)) problems.push({ file: c.file, line: 1, message: `related concept '${r}' does not exist` });
    for (const s of c.snippets)
      if (!snippetIds.has(s)) problems.push({ file: c.file, line: 1, message: `snippet '${s}' does not exist` });
    for (const q of c.questions) {
      if (q.snippet === null) continue;
      const target = snippetTargets.get(q.snippet);
      if (target === undefined)
        problems.push({ file: c.file, line: q.line, message: `snippet '${q.snippet}' does not exist` });
      else if (q.type !== "write" && q.type !== "fix")
        problems.push({ file: c.file, line: q.line, message: "only a write or fix question can name a snippet" });
      else if (target === null || linkText(target) !== linkText(q.answer ?? ""))
        problems.push({
          file: c.file,
          line: q.line,
          message: `the standard answer is not snippet '${q.snippet}''s code`,
        });
    }
  }
  return problems;
}

/** Loads every concept file; broken files become problems and are left out. */
export function loadConcepts(
  contentDir: string,
  vocab: Vocab,
  snippets: readonly Pick<Snippet, "id" | "fileId" | "itemId" | "target">[],
  problems: ContentProblem[],
): Concept[] {
  const parsed: Concept[] = [];
  for (const file of listConceptFiles(contentDir)) {
    try {
      const r = parseConceptFile(readFileSync(path.join(contentDir, file), "utf8"), file, vocab);
      problems.push(...r.errors);
      if (r.concept) parsed.push(r.concept);
    } catch (ex) {
      problems.push({ file, line: 1, message: `cannot parse: ${(ex as Error).message}` });
    }
  }
  const ids = new Map<string, string | null>();
  for (const s of snippets) if (!ids.has(s.fileId)) ids.set(s.fileId, null);
  for (const s of snippets) ids.set(s.id, s.itemId === null && s.id === s.fileId ? s.target : s.target);
  const cross = crossCheckConcepts(parsed, ids);
  problems.push(...cross);
  const broken = new Set(cross.map((p) => p.file));
  return inCurriculumOrder(
    parsed.filter((c) => !broken.has(c.file)),
    loadCurriculum(contentDir, problems),
  );
}

/** content/questions/_curriculum.yaml: folders in the order new concepts come in. */
export function loadCurriculum(contentDir: string, problems: ContentProblem[] = []): string[] {
  const file = `${QUESTIONS_DIR}/${CURRICULUM_FILE}`;
  let text: string;
  try {
    text = readFileSync(path.join(contentDir, file), "utf8");
  } catch {
    return [];
  }
  const doc = parseDocument(text, { version: "1.1", uniqueKeys: true });
  const raw = doc.errors.length ? null : (doc.toJS() as unknown);
  if (!Array.isArray(raw) || !raw.every((x) => isStr(x) && x.trim() !== "")) {
    problems.push({ file, line: 1, message: "the curriculum is a list of folders under content/questions/" });
    return [];
  }
  return (raw as string[]).map((x) => x.replace(/^\/+|\/+$/g, ""));
}

/** Stable: a concept's rank is its folder's place in the curriculum (unlisted last), then file order. */
export function inCurriculumOrder<C extends { file: string }>(concepts: readonly C[], curriculum: readonly string[]): C[] {
  const rank = (c: C) => {
    const i = curriculum.findIndex((f) => c.file.startsWith(`${QUESTIONS_DIR}/${f}/`));
    return i < 0 ? curriculum.length : i;
  };
  return concepts
    .map((c, i) => ({ c, i, r: rank(c) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.c);
}
