/**
 * The question source in the practice URL (S7), with readable keys so a
 * question session is a bookmark and a recipe step: `qtopic`, `qtype`,
 * `qstate`, `qtag`, `qdiff` (comma lists), `qconcept` / `qid` (ids),
 * `qmis=1` (misconceptions), `qnonew=1` (no new concepts).
 */
import type { ConceptStateFilter, QuestionSource } from "../practice/question-session.ts";
import { CONCEPT_STATES } from "../practice/question-session.ts";
import { QUESTION_TYPES, type QuestionType } from "./question-types.ts";

export const QUESTION_KEYS = ["qtopic", "qtype", "qstate", "qtag", "qdiff", "qconcept", "qid", "qmis", "qnonew"] as const;

const list = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);

export function encodeQuestions(src: QuestionSource | undefined, q: URLSearchParams): void {
  if (!src) return;
  const put = (k: string, v: readonly string[] | undefined) => {
    if (v && v.length) q.set(k, v.join(","));
  };
  put("qtopic", src.topics);
  put("qtype", src.types);
  put("qstate", src.states);
  put("qtag", src.tags);
  put("qdiff", src.difficulty);
  put("qconcept", src.concepts);
  put("qid", src.questions);
  if (src.misconceptions) q.set("qmis", "1");
  if (src.noNew) q.set("qnonew", "1");
}

export function decodeQuestions(q: URLSearchParams): QuestionSource | null {
  if (!QUESTION_KEYS.some((k) => q.has(k))) return null;
  const src: QuestionSource = {};
  const topics = list(q.get("qtopic"));
  if (topics.length) src.topics = topics;
  const types = list(q.get("qtype")).filter((t): t is QuestionType => (QUESTION_TYPES as readonly string[]).includes(t));
  if (types.length) src.types = types;
  const states = list(q.get("qstate")).filter((s): s is ConceptStateFilter =>
    (CONCEPT_STATES as readonly string[]).includes(s),
  );
  if (states.length) src.states = states;
  const tags = list(q.get("qtag"));
  if (tags.length) src.tags = tags;
  const diff = list(q.get("qdiff")).filter((d): d is "easy" | "medium" | "hard" => ["easy", "medium", "hard"].includes(d));
  if (diff.length) src.difficulty = diff;
  const concepts = list(q.get("qconcept"));
  if (concepts.length) src.concepts = concepts;
  const ids = list(q.get("qid"));
  if (ids.length) src.questions = ids;
  if (q.get("qmis") === "1") src.misconceptions = true;
  if (q.get("qnonew") === "1") src.noNew = true;
  return src;
}
