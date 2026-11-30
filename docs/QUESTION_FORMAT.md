# Question file format

The question track asks varied questions about Python and algorithms and grades them **by running real Python** (or by a verified answer key). Questions live in concept files: `content/questions/<group>/<topic>/<concept>.yaml`, one concept per file, each holding several questions. The spaced-repetition card is the concept; each review picks one of its questions.

Two parsers read these files and are tested to agree on every one of them: `app/src/content/questions.ts` (the app) and `tools/questions.py` (`pnpm validate`). Every answer is graded by one module, `tools/grader/grader.py`, used by the app's server (`POST /api/answer`) and by the validator, which proves every question (below). Code follows `docs/STYLE_GUIDE.md`; topics and patterns come from `content/_vocab.yaml`.

## The concept

```yaml
id: py.heapq.max-heap          # unique, dotted lowercase-kebab
title: Max-heap via negation
topic: heap                    # one topic from _vocab.yaml
tags: [heap, gotcha]           # optional, free-form
difficulty: medium             # easy | medium | hard (questions may override)
notes: heapq is a min-heap; push -x and negate on pop to get the largest first.
related: [py.heapq.tiebreak]   # optional: other concept ids
snippets: [py.heapq.max-heap]  # optional: snippet units this concept is about
preamble: |                    # optional: hidden code run before every question
  import heapq
questions:
  - ...
```

- `notes` (required) explain the concept in 1–2 lines; they are shown when you learn the concept and after every answer.
- A concept needs **at least 3 questions in at least 2 types**.
- Code goes in YAML block scalars (`|`). Code fields lose trailing whitespace; content files stay LF.
- YAML 1.1 as PyYAML reads it (`yes`/`no`/`on`/`off` are booleans, `y`/`n` are strings). Quote strings that start with a backtick, `-`, `[`, `{`, `*`, `&`, `!`, `%`, `@`, or contain `: ` or ` #`.
- Unknown keys are errors (usually typos). Files starting with `_` are not concepts: `_migration.yaml` (old drill ids → questions) and `_curriculum.yaml` (the folders in the order new concepts are introduced; every folder that holds concepts must be listed there, so a new folder gets its place on purpose).

## Every question

| Key | Meaning |
|---|---|
| `id` | kebab slug, unique in the concept; the global id is `<concept id>.<id>` (history is keyed by it) |
| `type` | `write`, `predict`, `choice`, `fill`, `fix`, `parsons`, `trace`, `pattern`, `complexity` (`breakit` is reserved) |
| `prompt` | the question in **our own words**; it must not give the answer away. Required for write, fill, parsons, choice, pattern. Inline backticks and fenced code render as code |
| `setup` | code run first and shown locked above the answer (optional) |
| `difficulty`, `tags`, `notes` | optional per-question overrides / extras |
| `snippet` | optional snippet unit this question practises: **Save my version** on it also feeds that unit's accepted alternatives in the typing track |

### The grading spec (code-answer types: write, fix, fill, parsons)

Your code runs after the concept's `preamble` and the question's `setup` in a fresh namespace; then, in this order (the first failure is the verdict):

- **`expect`**: a Python literal, as a YAML string (`expect: "'cba'"`, `expect: "[1, 4, 9]"`) or a bare integer (`expect: 8`). The answer's value is the first of: (a) the value of its last statement, if that is an expression; (b) the value of a single-name assignment, if the last statement is one; (c) the single printed line, which passes if it equals `str(expected)` or `repr(expected)`. A last `print(...)` (an expression whose value is `None`) counts as (c). Compared by equality **and type at every level** (`True` is not `1`, `[1, 2]` is not `[1.0, 2.0]`, dict items in the order they print).
- **`expect_stdout`**: the exact printed text, ignoring trailing whitespace on each line and trailing blank lines.
- **`check`**: a Python boolean expression evaluated after your code; it must be exactly `True`. In it, `rerun(name=value, ...)` runs your code again after the preamble with those names (instead of the setup) and gives its value, or its variables as attributes: `check: rerun(s="x9 Y") == "x9y"`.
- **`tests`**: code with `test_*` functions, run after your code (they see its names). The first failing one is reported: `assert a == b` / `assert a is b` say what came back and what was expected, other comparisons show both sides, and the helper `case(fn, args, expected)` names the inputs: `case(two_sum, ([3, 2, 4], 6), [1, 2])`.
- **`requires` / `forbids`**: names checked over **your own code** (fill: the fillers): AST node types (`ListComp`, `For`, `Lambda`, `JoinedStr`), names and attributes (`get`, `setdefault`, `Counter`), dotted chains (`heapq.heappush`), imported names, keyword arguments (`key=`). They keep "use `.get`" meaningful. Checked after the value.

At least one of `expect`, `expect_stdout`, `check`, `tests` is required. A verdict is a pass, or a fail with one clear reason: wrong value, wrong output, check failed, test failed, missing or forbidden technique, an exception (with a trimmed traceback), or "Timed out (infinite loop?)" (3 s).

## The types, with what the validator proves

### write

```yaml
  - id: w1
    type: write
    prompt: Push 5, 1 and 8 onto `h` so the largest pops first, then pop it into `top`.
    setup: |
      import heapq
      h = []
    answer: |
      for x in (5, 1, 8):
          heapq.heappush(h, -x)
      top = -heapq.heappop(h)
    check: top == 8 and sorted(-v for v in h) == [1, 5]
    requires: [heappush, heappop]
```

You type code in an editor below the locked setup. Any code that passes the spec is right; the `answer` is the standard one shown afterwards. **Proof:** the standard answer passes, and at least one automatic mutant of it fails (a number off by one, an operator or a look-alike method swapped, a slice changed, the last statement dropped; when nothing can be mutated, the last value replaced by `None`).

### predict

```yaml
  - id: p1
    type: predict
    prompt: What is `h[0]` after this runs?    # optional (default: what does it evaluate to?)
    code: |
      import heapq
      h = []
      for x in [5, 1, 8]:
          heapq.heappush(h, -x)
      h[0]
    answer: "-8"
```

`answer_kind: value` (default) — you type a Python literal, compared by value with `ast.literal_eval` (either quote style is fine); the code must end in an expression. `answer_kind: stdout` — you type the printed text (`answer` is that text). `answer_kind: exception` — you type the exception's name (`KeyError`; `KeyError: 'x'` also counts). **Proof:** running `code` gives exactly the stored `answer`.

### choice

```yaml
  - id: c1
    type: choice
    prompt: "`h` is a max-heap stored as negatives. Which expression pops the largest value?"
    setup: |
      import heapq
      h = [-8, -5, -1]
    options:
      - code: -heapq.heappop(h)
        correct: true
      - code: heapq.heappop(h)
        why: Returns the stored negative (-8), not the value.
      - code: max(h)
        why: Looks at the stored negatives, so it returns -1, and it doesn't pop.
    verify: {expect: 8}
```

3–5 options, each with exactly one of `text` or `code`. Every wrong option needs a `why` (a plausible misconception, not filler): it is shown when you pick it and feeds the Misconceptions stats. Single answer: exactly one `correct: true`; `multi: true`: several, and a submission must pick all and only the correct ones. Options are reshuffled every time the question is shown. **Proof:** with `verify` (`expect` / `expect_stdout` / `check`), every code option is run on a fresh setup and exactly the correct ones satisfy it.

### fill

```yaml
  - id: f1
    type: fill
    prompt: Fill in the blanks so `largest` ends up as the biggest number and it leaves the heap.
    setup: |
      import heapq
      nums = [4, 9, 2]
      h = []
    template: |
      for x in nums:
          heapq.heappush(h, {{-x}})
      largest = {{-heapq.heappop(h)}}
    check: largest == 9 and sorted(h) == [-4, -2]
    blanks:                     # optional, one entry per blank, in order
      - {}
      - {requires: [heappop]}
```

The template is shown locked except the blanks (`{{standard filler}}`); Tab / Shift+Tab move between them. **The filled code is run** against the spec, so any filler that passes is right. Per blank: `requires` / `forbids`, and `exact: true` only where running can't tell (each use is logged in `DECISIONS.md`). **Proof:** the standard fillers pass; for each blank, an empty filler and `None` both fail.

### fix

```yaml
  - id: fx1
    type: fix
    symptom: For `nums = [3, 2, 4]` and `target = 6` it returns `[0, 0]`, pairing the 3 with itself.
    buggy: |
      def two_sum(nums, target):
          seen = {}
          for i, num in enumerate(nums):
              seen[num] = i
              if target - num in seen:
                  return [seen[target - num], i]
          return []
    answer: |
      def two_sum(nums, target):
          seen = {}
          for i, num in enumerate(nums):
              if target - num in seen:
                  return [seen[target - num], i]
              seen[num] = i
          return []
    tests: |
      def test_two_sum():
          case(two_sum, ([3, 2, 4], 6), [1, 2])
          case(two_sum, ([3, 3], 6), [0, 1])
```

The editor starts with `buggy`; the `symptom` says what goes wrong (not where). **Proof:** `buggy` fails the spec and the standard `answer` passes.

### parsons

```yaml
  - id: ps1
    type: parsons
    prompt: Order the lines so `pair` holds the two positions whose numbers add up to `target`.
    setup: |
      nums = [4, 11, 7, 2]
      target = 9
      pair = None
    answer: |
      seen = {}
      for i, num in enumerate(nums):
          if target - num in seen:
              pair = (seen[target - num], i)
          seen[num] = i
    distractors:
      - code: seen[num] = num
        why: The dict must remember where a number was (its index), not the number itself.
    indent: user                # given (default: lines keep their indentation) | user
    check: pair == (2, 3)
```

The lines of `answer` (at least 3, indented in steps of 4) are shown shuffled, with the distractors. You reorder (`Alt+↑/↓` or drag), indent (`Tab` / `Shift+Tab`, when `indent: user`) and exclude distractors (`x`). **The assembled code is run**: any order that passes counts. Placing a distractor fails with its `why`. **Proof:** the standard order passes; including any distractor fails; no distractor repeats a line of the answer.

### trace

```yaml
  - id: t1
    type: trace
    prompt: What is `-h[0]` the third time execution reaches the marked line?
    code: |
      import heapq
      h = []
      for x in [5, 1, 8, 3]:
          heapq.heappush(h, -x)
          # @here
    ask: -h[0]
    hit: 3                      # optional, default 1
    answer: "8"
```

The code has exactly one line `# @here` (indented like the statement it stands for). The grader replaces it with a hook that, on the `hit`-th time execution reaches it, evaluates `ask` in that frame. You type a Python literal. **Proof:** the instrumented run gives exactly the stored `answer`.

### pattern

```yaml
  - id: pt1
    type: pattern
    prompt: A shop lists item prices in the order they were added. Given a gift card value, find two
      different items whose prices use up the card exactly, reporting their positions. One pass should do.
    answer: hashing             # or a list of acceptable patterns
    distractors:
      - pattern: two-pointers
        why: Walking in from both ends needs the prices sorted, and sorting loses the original positions.
      - pattern: sliding-window
        why: The two items needn't be next to each other, so there is no window to slide.
      - pattern: binary-search
        why: Searching for each partner needs sorted prices and costs O(n log n) overall.
```

A short problem description in our own words that **does not name the pattern or its keywords**. Four options are shown: the first `answer` plus the distractors, topped up from `confusable` in `_vocab.yaml` when fewer than 3 are authored. **Checks:** every pattern is in the vocabulary; at least one distractor has a `why`; exactly four options.

### complexity

```yaml
  - id: cx1
    type: complexity
    prompt: Time and space of this one-pass solution, for a list of n numbers?
    code: |                     # or approach: a description in words
      def two_sum(nums, target):
          ...
    time: O(n)
    space: O(n)
```

You pick time and space from rows of chips (keys `1–9` for time, `Shift+1–9` for space); both must be right. Values come from the canonical list, grouped in rows of at most 9 (each row shows the group of its correct value): `O(1)`, `O(log n)`, `O(n)`, `O(n log n)`, `O(n²)`, `O(n³)`, `O(2ⁿ)`, `O(n·2ⁿ)`, `O(n!)`; `O(k)`, `O(log k)`, `O(n + k)`, `O(n log k)`, `O(k log n)`, `O(n·k)`; `O(m + n)`, `O(min(m, n))`, `O(m·n)`, `O(m·n·k)`, `O(m log n)`, `O(m·n log(m·n))`; `O(V)`, `O(E)`, `O(V + E)`, `O((V + E) log V)`, `O(E log E)`, `O(V²)`, `O(V·E)`, `O(V³)`; `O(L)`, `O(n·L)`, `O(n·L²)`, `O(n·L log L)`, `O(n²·L)`; `O(h)` (a tree's height), `O(h + k)`, `O(n·h)`, `O(w)` (its widest level); `O(√n)`, `O(n log log n)`, `O(n√n)`, `O(log² n)` (the list is `COMPLEXITY_FAMILIES` in `tools/grader/grader.py` and `app/src/content/question-types.ts`). **Check:** both values are canonical.

## What the validator checks (`pnpm validate`)

1. The schema, in both parsers (identical rules and messages, `tests/questions-crosscheck.test.ts`): required keys per type, no unknown keys, vocabulary terms, option counts, a `why` on every wrong option, blanks and markers, at least 3 questions in 2 types per concept.
2. Repo-wide: concept ids unique; `related`, `snippets` and `snippet` point at existing ids.
3. **The proof of every question** (above), run by the shared grader in a process per concept file (`tools/grader/prove_file.py`); a mutant that loops forever stops at a step budget and counts as caught.

`pnpm e2e:questions` then submits every standard answer, every wrong option and up to three mutants per code question through the real server's `/api/answer`.

Validate one file: `node tools/run_python.mjs tools/validate_snippets.py content/questions/python/heapq/max-heap.yaml`. Inspect what the parser extracts: `--dump-questions`.

## Answers and the client

The server keeps the full questions; the app's content index has them **without** their grading specs (`expect`, `expect_stdout`, `check`, `tests`, `requires`, `forbids`, `verify`, `preamble`). The client sends only `{questionId, answer}`:

| Type | `answer` sent |
|---|---|
| write, fix | the code |
| fill | the fillers, one string per blank |
| parsons | `{"lines": [{"i": <canonical line index>, "indent": <level>}, ...]}` (distractors are indexed after the answer's lines) |
| predict, trace | the text typed |
| choice, pattern | the picked option indexes (canonical order), e.g. `[2]` |
| complexity | `{"time": "O(n)", "space": "O(1)"}` |
