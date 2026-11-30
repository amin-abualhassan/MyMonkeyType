---
name: add-question
description: Write one MyMonkeyType concept file (content/questions/**/<concept>.yaml) with several questions of different types (write, predict, choice, fill, fix, parsons, trace, pattern, complexity), every one proved by the validator. Use when asked to add questions, a concept, quiz items, or to turn a snippet, drill or miss into question-track content.
---

# Add a concept (question track)

Read first: `docs/QUESTION_FORMAT.md` (the format, a full example of every
type, the grading rules), `docs/STYLE_GUIDE.md` (code style),
`content/_vocab.yaml` (topics, patterns, `confusable`). Look at
`content/questions/python/heapq/max-heap.yaml` and
`content/questions/patterns/complement-map.yaml`.

## Rules

1. **One concept per file**, `content/questions/<group>/<topic>/<concept>.yaml`
   (kebab file names, never ad-blocker words: ads, track, banner, pixel…).
   The concept is one idea you can be asked about in several ways: "max-heap
   via negation", "dict.get with a default", "sliding window with a set".
   Ids: dotted lowercase-kebab, unique (`py.dict.get-default`,
   `algo.dijkstra.stale-entries`, `problem.two-sum`). A new folder gets a
   line in `content/questions/_curriculum.yaml` (the order new concepts
   come in; a test checks every folder is listed).
2. **At least 3 questions in at least 2 types** (the parsers refuse less).
   Mix recognition (choice, predict, pattern, trace, complexity) with
   production (write, fill, fix, parsons); production should be about half.
3. `notes` (required): the concept in 1–2 lines, the why, not a restatement
   of a question. `topic`: one topic from the vocabulary (don't edit
   `_vocab.yaml`; report a missing term instead).
4. **Prompts in our own words**, never copied from LeetCode or NeetCode,
   and they give nothing away: a pattern description never names the
   pattern or its keywords ("window", "two pointers"), a write prompt says
   what to achieve, and names a technique only when the technique is the
   point ("using `.get`": then `requires: [get]`).
5. **Specs that catch mistakes.** `check` / `expect` / `tests` must fail for
   plausible wrong answers, not only for nonsense: check every result that
   matters (the value and the state left behind), use a second input via
   `rerun(...)` or `tests` with `case(...)` where one input can't tell a
   right answer from a near miss (`isalpha` vs `isalnum`, `<` vs `<=`).
   The validator proves a write question's spec kills at least one
   automatic mutant; aim for all of them.
6. **choice**: 3–5 options, distractors are real misconceptions (what
   people actually write), every wrong option has a `why` that explains
   the mistake in one sentence. Give code options a `verify` spec when they
   can be run (the validator then runs every option): aim for 40%+ of choice
   questions with `verify`.
7. **fill**: blank the key part (the heap push with its tuple, the loop
   condition, the `key=` lambda), not trivia; the filled code is run, so
   any filler that works counts; use `exact: true` only where running
   can't tell (and say why in `notes`).
8. **fix**: a realistic bug (off by one, the wrong method, a missing
   return, mutating while iterating) and a `symptom` that says what goes
   wrong, not where.
9. **parsons**: 4–8 lines; `indent: user` when indentation is part of the
   skill; distractors are plausible wrong lines with a `why`.
10. **trace**: one `# @here` line; `ask` an expression whose value at the
    n-th visit is worth predicting (a loop variable midway, a stack's top).
11. **pattern**: one per problem; `answer` from the vocabulary (a list when
    two patterns both solve it); 3 distractors with `why`s from the
    `confusable` list or your own.
12. **complexity**: canonical values only (the list in QUESTION_FORMAT.md);
    `code` or an `approach` in words; time and space of the whole thing.
13. Code follows the style guide (`ruff format` style: double quotes, 4
    spaces). Every code field is valid Python.

## Validate

```
node tools/run_python.mjs tools/validate_snippets.py content/questions/<path>.yaml
```

until it prints `OK`. Never weaken a spec to make a proof pass: fix the
answer or the question. Then check the parsers agree:
`npx vitest run tests/questions-crosscheck.test.ts`.

Optional, for strength: `node tools/run_python.mjs tools/mutation_check_questions.py --file <path>`
lists mutants of your standard answers that survive.
