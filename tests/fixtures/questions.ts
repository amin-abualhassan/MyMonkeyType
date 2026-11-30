/**
 * Concept-file fixtures for tests/questions-crosscheck.test.ts: one valid
 * concept covering every type, and malformed variants (each breaks one rule
 * and names a substring of the message both parsers must report).
 */

export const VALID = `id: fx.sample
title: Sample concept
topic: heap
tags: [heap]
difficulty: easy
notes: A sample for the parser tests.
questions:
  - id: w1
    type: write
    prompt: Set x to 2.
    answer: |
      x = 2
    check: x == 2
  - id: p1
    type: predict
    code: |
      1 + 1
    answer: "2"
  - id: c1
    type: choice
    prompt: Which is two?
    options:
      - text: "2"
        correct: true
      - text: "3"
        why: Three.
      - code: 1 + 2
        why: Also three.
  - id: f1
    type: fill
    prompt: Fill it.
    template: |
      x = {{2}}
    blanks:
      - exact: true
    check: x == 2
  - id: x1
    type: fix
    symptom: x ends up 3.
    buggy: |
      x = 3
    answer: |
      x = 2
    expect: 2
  - id: s1
    type: parsons
    prompt: Order them.
    answer: |
      a = 1
      b = 2
      c = a + b
    distractors:
      - code: c = a - b
        why: Adds, not subtracts.
    check: c == 3
  - id: t1
    type: trace
    code: |
      for i in range(3):
          # @here
          pass
    ask: i
    hit: 2
    answer: "1"
  - id: n1
    type: pattern
    prompt: A problem described in other words.
    answer: [sliding-window]
    distractors:
      - pattern: two-pointers
        why: Not two ends.
      - pattern: prefix-sum
      - pattern: binary-search
  - id: k1
    type: complexity
    approach: Scan once.
    time: O(n)
    space: O(1)
`;

/** name -> [YAML text, a substring of the expected message] */
export const MALFORMED: Record<string, [string, string]> = {
  not_yaml: ["id: [unclosed\n", "not valid YAML"],
  not_mapping: ["- a\n- b\n", "a concept file is a YAML mapping"],
  duplicate_key: [
    VALID.replace(
      "title: Sample concept",
      "title: Sample concept\ntitle: Again",
    ),
    "not valid YAML",
  ],
  unknown_concept_key: [
    VALID.replace("tags: [heap]", "tags: [heap]\nsource: x"),
    "unknown key 'source'",
  ],
  bad_id: [
    VALID.replace("id: fx.sample", "id: Fx_Sample"),
    "id must be dotted lowercase-kebab",
  ],
  no_title: [VALID.replace("title: Sample concept\n", ""), "title is required"],
  bad_topic: [
    VALID.replace("topic: heap", "topic: heaps"),
    "topic 'heaps' is not in _vocab.yaml",
  ],
  no_notes: [
    VALID.replace("notes: A sample for the parser tests.\n", ""),
    "notes are required",
  ],
  bad_difficulty: [
    VALID.replace("difficulty: easy\n", "difficulty: trivial\n"),
    "difficulty must be easy, medium or hard",
  ],
  no_questions: [
    "id: fx.e\ntitle: E\ntopic: heap\ndifficulty: easy\nnotes: N\nquestions: []\n",
    "questions must be a non-empty list",
  ],
  too_few: [
    "id: fx.e\ntitle: E\ntopic: heap\ndifficulty: easy\nnotes: N\nquestions:\n  - id: w1\n    type: write\n    prompt: P\n    answer: x = 1\n    check: x == 1\n",
    "at least 3 questions in at least 2 types",
  ],
  bad_type: [VALID.replace("type: write", "type: writ"), "type must be one of"],
  reserved_type: [
    VALID.replace("type: write", "type: breakit"),
    "reserved for later",
  ],
  dup_question: [
    VALID.replace("id: p1", "id: w1"),
    "question id 'w1' is used twice",
  ],
  bad_qid: [
    VALID.replace("id: p1", "id: P_1"),
    "question id must be a kebab slug",
  ],
  key_not_allowed: [
    VALID.replace(
      "    answer: |\n      x = 2\n    check: x == 2",
      "    answer: |\n      x = 2\n    check: x == 2\n    options: []",
    ),
    "key 'options' is not allowed on a write question",
  ],
  write_no_prompt: [
    VALID.replace("    prompt: Set x to 2.\n", ""),
    "a write question needs a prompt",
  ],
  write_no_spec: [
    VALID.replace("    check: x == 2\n  - id: p1", "  - id: p1"),
    "needs expect, expect_stdout, check or tests",
  ],
  write_no_answer: [
    VALID.replace(
      "    answer: |\n      x = 2\n    check: x == 2",
      "    check: x == 2",
    ),
    "a write question needs answer",
  ],
  float_expect: [
    VALID.replace("    expect: 2", "    expect: 2.5"),
    "expect must be a Python literal in a string",
  ],
  bad_tests: [
    VALID.replace("    expect: 2", "    tests: assert x == 2"),
    "tests must be code with at least one def test_",
  ],
  bad_requires: [
    VALID.replace(
      "    check: x == 2\n  - id: p1",
      "    check: x == 2\n    requires: get\n  - id: p1",
    ),
    "requires must be a list of names",
  ],
  predict_no_answer: [
    VALID.replace('    answer: "2"\n  - id: c1', "  - id: c1"),
    "a predict question needs answer",
  ],
  bad_answer_kind: [
    VALID.replace(
      '    answer: "2"\n  - id: c1',
      '    answer: "2"\n    answer_kind: output\n  - id: c1',
    ),
    "answer_kind must be value, stdout or exception",
  ],
  choice_two_options: [
    VALID.replace("      - code: 1 + 2\n        why: Also three.\n", ""),
    "needs 3-5 options",
  ],
  choice_no_why: [
    VALID.replace("        why: Three.\n", ""),
    "every wrong option needs a why",
  ],
  choice_two_correct: [
    VALID.replace("        why: Three.\n", "        correct: true\n"),
    "exactly one correct option",
  ],
  choice_text_and_code: [
    VALID.replace('      - text: "3"', '      - text: "3"\n        code: "3"'),
    "exactly one of text or code",
  ],
  choice_bad_verify: [
    VALID.replace(
      "        why: Also three.\n",
      "        why: Also three.\n    verify: {expect: 2, run: 1}\n",
    ),
    "verify is a mapping of expect",
  ],
  fill_no_blank: [
    VALID.replace("      x = {{2}}", "      x = 2"),
    "template needs at least one {{blank}}",
  ],
  fill_empty_blank: [
    VALID.replace("      x = {{2}}", "      x = {{ }}"),
    "every {{blank}} needs its standard filler",
  ],
  fill_blanks_count: [
    VALID.replace(
      "    blanks:\n      - exact: true\n",
      "    blanks:\n      - exact: true\n      - exact: false\n",
    ),
    "blanks must list 1 entr(ies)",
  ],
  fix_no_symptom: [
    VALID.replace("    symptom: x ends up 3.\n", ""),
    "a fix question needs symptom",
  ],
  fix_no_buggy: [
    VALID.replace("    buggy: |\n      x = 3\n", ""),
    "a fix question needs buggy",
  ],
  parsons_short: [
    VALID.replace(
      "      c = a + b\n    distractors",
      "    distractors",
    ).replace("    check: c == 3", "    check: b == 2"),
    "needs at least 3 lines",
  ],
  parsons_distractor_no_why: [
    VALID.replace("        why: Adds, not subtracts.\n", ""),
    "each distractor needs code and why",
  ],
  parsons_bad_indent: [
    VALID.replace(
      "    distractors:\n      - code: c = a - b",
      "    indent: auto\n    distractors:\n      - code: c = a - b",
    ),
    "indent must be given or user",
  ],
  trace_two_markers: [
    VALID.replace(
      "          # @here\n          pass",
      "          # @here\n          # @here\n          pass",
    ),
    "exactly one '# @here' line (found 2)",
  ],
  trace_no_ask: [
    VALID.replace("    ask: i\n", ""),
    "a trace question needs ask",
  ],
  trace_bad_hit: [
    VALID.replace("    hit: 2", "    hit: 0"),
    "hit must be a whole number from 1",
  ],
  pattern_unknown: [
    VALID.replace(
      "    answer: [sliding-window]",
      "    answer: [sliding-windows]",
    ),
    "pattern 'sliding-windows' is not in _vocab.yaml",
  ],
  pattern_no_why: [
    VALID.replace("        why: Not two ends.\n", ""),
    "at least one distractor with a why",
  ],
  // with fewer than 3 distractors the vocabulary's confusable list tops the options up; more than 3 is an error
  pattern_too_many: [
    VALID.replace(
      "      - pattern: binary-search\n",
      "      - pattern: binary-search\n      - pattern: dp-1d\n",
    ),
    "at most 3 distractors",
  ],
  pattern_dup: [
    VALID.replace(
      "      - pattern: binary-search",
      "      - pattern: prefix-sum",
    ),
    "listed twice",
  ],
  complexity_both: [
    VALID.replace(
      "    approach: Scan once.",
      "    approach: Scan once.\n    code: x = 1",
    ),
    "exactly one of code or approach",
  ],
  complexity_unknown: [
    VALID.replace("    time: O(n)", "    time: O(N)"),
    "time 'O(N)' is not a canonical complexity",
  ],
  bad_snippet_ref: [
    VALID.replace(
      "    check: x == 2\n  - id: p1",
      "    check: x == 2\n    snippet: Not An Id\n  - id: p1",
    ),
    "snippet must be a snippet unit id",
  ],
};
