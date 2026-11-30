---
name: add-snippet
description: Write one practice snippet (or one multi-item file) for MyMonkeyType's content/ folder, with metadata, typed region, tests and a prompt in our own words, then validate it. Use when asked to add a snippet, idiom, algorithm, pattern or LeetCode problem to the trainer.
---

# Add a snippet

A snippet is something the user will type from memory many times, so it must
be correct, canonical and consistent with every other snippet.

## Read first (every time)

- `docs/CONTENT_FORMAT.md`: the file format (header, `# @type-start/end`,
  `# @prefill-start/end`, `# @item`, `# @tests`), folders, ids, what the
  validator checks.
- `docs/STYLE_GUIDE.md`: names (`l, r`, `lo, hi, mid`, `res`, `seen`, `q`,
  `heap`, `adj`, `grid/rows/cols/r/c`, `dirs`, `dp`, `dfs` + `@cache`, …),
  LeetCode signature style for problems, Python habits.
- `content/_vocab.yaml`: the only allowed `kind`, `topics`, `patterns`,
  `structures`, `sources` values (`tags` are free-form).
- One existing file of the same category as a model, e.g.
  `content/problems/trapping_rain_water.py`, `content/python/heapq_basics.py`
  (multi-item), `content/gotchas/grid_aliasing.py`,
  `content/data-structures/min_stack.py` (prefill), `content/algorithms/graph/dijkstra.py`.

## Rules

1. **Folder = category; id prefix by folder:** `python/` → `py.`, `gotchas/` →
   `gotcha.`, `boilerplate/` → `bp.`, `data-structures/` → `ds.`,
   `algorithms/` → `algo.` (`algo.<sub>.` in subfolders), `patterns/` →
   `pattern.`, `problems/` → `lc.<leetcode-slug>`. Ids are lowercase,
   dotted, kebab-case and unique across the repo (`grep -r "id: <id>" content`).
2. **File names:** `snake_case.py`. Never a blocked word anywhere in a path:
   `ads`, `advert`, `analytics`, `track`, `telemetry`, `sentry`, `beacon`,
   `pixel`, `banner` (and plurals, `tracking`, …).
3. **Vocabulary:** only values from `content/_vocab.yaml`. Don't invent
   terms; pick the closest existing one. (If a term is truly missing, add it
   to `_vocab.yaml` first, only when you are the only one editing content.)
4. **Typed region:** the canonical solution only, the way an interviewer
   expects it. No comments (except a rare `# why: …`), no docstrings, no
   multi-line string literals, no backslash line continuations, lines ≤ 88
   characters, ruff-formatted. Prefer one statement per line and short,
   standard forms over clever one-liners.
5. **Problems:** `class Solution:` + LeetCode's method name and signature with
   `typing` imports (`List`, `Optional`) as the **prefill**; the body is
   typed. Design problems (LRU Cache, MedianFinder, …) prefill only the
   `class` line and type all methods. Helper classes LeetCode provides
   (`ListNode`, `TreeNode`) go above the prefill, outside the typed region.
   Required: `prompt` (≤ 400 characters, **our own words**: never LeetCode's
   or NeetCode's text, examples or code), `leetcode: {id, slug}`,
   `sources` (`neetcode-150`, `blind-75`, `grind-75`, `leetcode`, …).
6. **Everything except problems:** built-in generics (`list[int]`,
   `X | None`), functions unless it is a data structure (`class Trie:`).
7. **Header:** `title`, `topics`, `difficulty` always; `patterns`,
   `structures`, `sources`, `complexity` ("O(…)" strings) and `notes` (the
   key insight or trap, 1–2 sentences) whenever they apply. `related` and
   `variant_of` only with ids that exist.
8. **Gotchas:** the typed region shows the **correct** way; `notes` explains
   the trap; the tests show both (that the right way works and that the trap
   really bites).
9. **Multi-item files** (idioms that belong together): `items:` in the
   header and one `# @item <slug>` region each; 2–4 items per file.
10. **Tests:** after `# @tests`, `test_*` functions with at least 3
    meaningful asserts: edge cases that matter (empty, single element,
    duplicates, negatives, ties, cycles, disconnected graphs, …). Standard
    library only. Our own examples.

11. **Phase 2 (problems):** every problem has a prefill. **Wherever a
    brute-force answer is easy to write, add a randomised cross-check**: a
    `brute_…` reference in the tests section, `rng = random.Random(<int>)`,
    and `for _ in range(N)` with N ≥ 200 comparing the solution with it
    (`docs/CONTENT_FORMAT.md` "Randomised cross-checks"). Keep inputs small.
    Still at least 3 hand-written edge-case asserts besides it.
12. **Authored blanks (cloze):** mark the 1–3 key lines with a trailing
    `  # @blank`, or list key substrings in a `blanks:` header (whole tokens,
    balanced brackets and quotes). At least 30% of new problems need them;
    put them on the lines worth recalling (the recurrence, the condition, the
    heap push, the `key=` lambda).

## Validate (must pass)

```
node tools/run_python.mjs tools/validate_snippets.py content/<folder>/<file>.py
```

`py -3 -m ruff format content/<folder>/<file>.py` fixes formatting. Then run
the file's own tests the same way (the validator runs them). Fix everything
the validator reports; never weaken a test to make it pass. Its last line
counts the problem files with a cross-check (`--crosschecks` lists them).

## Typing check (after a batch; one runner at a time)

`pnpm e2e:content` types every snippet with real key presses in all three
editor presets and must finish at 100% accuracy. It starts its own server on
port 4546, so only one run at a time.

## Phase 2.5: syntax drills (`content/drills/`, `kind: drill`)

> Retired by the question track (S6): there is no `content/drills/` any more.
> A short recall task is a question in a concept file now (skill
> `add-question`). Rules 13–18 describe the drill format the engine and the
> e2e fixtures (`e2e/fixtures/content/drills/`) still use.

Read `docs/CONTENT_FORMAT.md` "Drills" and the source sheet
`docs/sources/python-syntax-drills.md`; model: `content/drills/27_gotchas.py`.

13. **One file per set**, `content/drills/NN_<topic>.py` (`NN` = curriculum
    order), id `drill.<topic>`, title = the set's name, 10–20 items. Item ids
    are slugs; each unit id is `drill.<topic>.<item>`.
14. **Each item** has, in its `items` entry: `title`, `prompt` (one clear
    sentence in our own words, plus a `|-` block with a fenced ```` ```python ````
    block for predict / fix / translate), `drill_type` (`write`, `predict`,
    `fix`, `translate`), `difficulty` (mix easy, medium and a few hard
    "tricky" ones), `notes` (the why, the trap or the complexity, one line),
    `tags` (`seed` for the sheet's own items), and **at least one check**:
    `expect` (the value as Python's `repr` prints it, as a YAML string:
    `expect: "[1, 4, 9]"`, `expect: "'abc'"`), `expect_stdout` (exact text,
    `"4\n3\n"`), or `check` (a Python expression true after the answer:
    `check: grid[1] == [0, 0, 7, 0] and grid[0] == [0] * 4`).
15. **Item code** under `# @item <id>`: optional `# @setup` (values shown
    locked above the answer: never typed) then `# @answer`; up to four
    `# @alt` blocks for genuinely equivalent answers (never the requested
    technique skipped: "using `.get`" means only `.get` answers; "two
    different ways" means two items). An alternative may not be a prefix of
    another answer. Shared imports and helper classes go before the first
    `# @item`. House style applies to answers (ruff: double quotes); the app
    accepts either quote style anyway.
16. **Types.** `predict`: the prompt's code ends in an expression; the
    answer is that value as a literal (`-4`, `"dlroW ,olleH"`, `[1, 4, 9]`)
    and `expect` says the same in repr form. `fix`: the prompt's block is
    the buggy code (it must fail the checks or raise); the answer is the
    corrected code (whole snippet, or the corrected lines with the rest as
    setup). `translate`: the prompt's block is working code in one style;
    the answer does the same in the style asked for (must differ).
17. **Checks must catch mistakes.** Prefer `check` over a lone `expect` when
    the answer is statements; check every value the task mentions; for
    "without changing `nums`" also check `nums` is unchanged. Imagine an
    off-by-one or the wrong method: the check must fail. When one setup
    value can't tell right from wrong (a palindrome, a list with no zero),
    try the code on more inputs with `rerun(...)` in the check:
    `check: rerun(nums=[0, 1]) is False` (DECISIONS #225).
18. Drill files need no `test_*` functions (the item checks are the tests).

## Phase 2.5: re-solve variants (`problems/`, `drill_type: resolve`)

19. A re-solve variant is a problem file next to the canonical one:
    `problems/<slug>_resolve_<style>.py`, id `lc.<slug>.resolve-<style>`,
    title `"<Problem> (re-solve: <style in words>)"`, the canonical's
    `leetcode` and `sources`, `variant_of: lc.<slug>`, `drill_type: resolve`,
    `recall: true`, the same prefill (signature), a prompt that names the
    problem and **the style** ("Re-solve Valid Anagram from a blank editor,
    in this style - one 26-slot list, +1 for s and -1 for t."), its own tests
    (3+ asserts, a cross-check when easy). The validator also runs the
    canonical problem's tests against it.

## Question track

A new problem should also get a concept file with a pattern question, a
complexity question and a production question (fill or parsons graded by
the problem's own tests): run `tools/problems_to_questions.py` for a draft
and finish it with the `add-question` skill. A new data structure or
algorithm gets a "how it works" concept (`content/questions/<group>/…`).
New re-solve variants can declare `requires` / `forbids` in their header so
solve from blank checks the style.
