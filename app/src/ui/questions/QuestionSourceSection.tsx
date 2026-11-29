/**
 * The question source of a question session (S7), in the setup drawer and in
 * a recipe's questions step: question types, topics, concept states,
 * difficulty, tags, misconceptions, and whether new concepts may come in.
 */
import { QUESTION_TYPES } from "../../content/question-types.ts";
import {
  CONCEPT_STATES,
  type QuestionSource,
} from "../../practice/question-session.ts";
import { useConcepts } from "./concept-cards.ts";
import { TYPE_LABELS } from "./QuestionView.tsx";

/** src with `key` set to value, or left out when value is undefined */
function without(
  src: QuestionSource,
  key: keyof QuestionSource,
  value: unknown,
): QuestionSource {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(src)) if (k !== key) out[k] = v;
  if (value !== undefined) out[key] = value;
  return out as QuestionSource;
}

const chip = (on: boolean) =>
  `rounded px-2 py-0.5 text-xs ${on ? "bg-main text-bg" : "bg-sub-alt text-sub hover:text-text"}`;

export function QuestionSourceSection({
  src,
  onChange,
  testPrefix = "qsrc",
}: {
  src: QuestionSource;
  onChange: (src: QuestionSource) => void;
  testPrefix?: string;
}) {
  const concepts = useConcepts();
  const topics = [...new Set(concepts.map((c) => c.topic))].sort();
  const tags = [...new Set(concepts.flatMap((c) => c.tags))].sort();
  const toggle = (
    key: "types" | "states" | "topics" | "tags" | "difficulty",
    value: string,
  ) => {
    const cur = (src[key] as string[] | undefined) ?? [];
    const next = cur.includes(value)
      ? cur.filter((x) => x !== value)
      : [...cur, value];
    onChange(without(src, key, next.length ? next : undefined));
  };
  const on = (key: keyof QuestionSource, value: string) =>
    ((src[key] as string[] | undefined) ?? []).includes(value);
  const row = (
    label: string,
    key: "types" | "states" | "topics" | "tags" | "difficulty",
    values: readonly string[],
    show = (v: string) => v,
  ) => (
    <div
      className="flex flex-wrap items-center gap-1"
      data-testid={`${testPrefix}-${key}`}
    >
      <span className="w-24 text-xs text-sub">{label}</span>
      {values.map((v) => (
        <button
          key={v}
          type="button"
          data-chip={v}
          aria-pressed={on(key, v)}
          className={chip(on(key, v))}
          onClick={() => toggle(key, v)}
        >
          {show(v)}
        </button>
      ))}
    </div>
  );
  const flag = (key: "misconceptions" | "noNew", label: string) => (
    <label className="flex items-center gap-2 text-xs text-sub">
      <input
        type="checkbox"
        data-testid={`${testPrefix}-${key}`}
        checked={src[key] === true}
        onChange={(e) => {
          onChange(without(src, key, e.target.checked ? true : undefined));
        }}
      />
      {label}
    </label>
  );
  return (
    <div className="space-y-1.5" data-testid={`${testPrefix}-section`}>
      {row(
        "question type",
        "types",
        QUESTION_TYPES,
        (t) => TYPE_LABELS[t as keyof typeof TYPE_LABELS],
      )}
      {row("concept state", "states", CONCEPT_STATES)}
      {row("difficulty", "difficulty", ["easy", "medium", "hard"])}
      {row("topic", "topics", topics)}
      {tags.length > 0 && row("tag", "tags", tags)}
      <div className="flex flex-wrap gap-4">
        {flag(
          "misconceptions",
          "only misconceptions (a wrong option picked in the last 2 weeks)",
        )}
        {flag("noNew", "no new concepts")}
      </div>
    </div>
  );
}
