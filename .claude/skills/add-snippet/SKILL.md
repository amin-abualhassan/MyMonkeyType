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
