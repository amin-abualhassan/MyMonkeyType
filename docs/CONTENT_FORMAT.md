# Snippet file format

Every practice unit is a real, runnable Python file under `content/`, with a YAML-style comment header, region markers that say what you type, and tests in the same file. Two parsers read these files and are tested to agree on every one of them: `app/src/content/parser.ts` (the app) and `tools/validate_snippets.py` (`pnpm validate`).

Coding conventions for the code itself: `docs/STYLE_GUIDE.md`. Allowed vocabulary: `content/_vocab.yaml`.

## Where files go

- One folder per category; the folder decides the `kind` (enforced):

  | Folder | `kind` | id prefix (convention) |
  |---|---|---|
  | `python/` | `idiom` | `py.` |
  | `gotchas/` | `gotcha` | `gotcha.` |
  | `boilerplate/` | `boilerplate` | `bp.` |
  | `data-structures/` | `data-structure` | `ds.` |
  | `algorithms/` | `algorithm` | `algo.` (`algo.graph.` in `algorithms/graph/`) |
  | `patterns/` | `pattern` | `pattern.` |
  | `problems/` | `problem` | `lc.<leetcode-slug>` |
  | `drills/` | `drill` | `drill.<set>` (see "Drills" below) |

- Subfolders are allowed (`algorithms/graph/dijkstra.py`); the folder path becomes the "path" filter.
- File names: `snake_case.py`. Never use ad-blocker words in names (`ads`, `track`, `banner`, `pixel`, …; see `CLAUDE.md`).
- Files must be UTF-8, LF line endings, final newline, 4-space indentation, no tabs, no trailing whitespace, and `ruff format` clean (`py -3 -m ruff format <file>` fixes formatting).

## A complete single-snippet file

```python
# ---
# id: algo.graph.dijkstra
# title: Dijkstra's shortest paths (heap)
# kind: algorithm
# topics: [graph, shortest-path]
# patterns: [greedy]
# structures: [heap, adjacency-list]
# difficulty: medium
# sources: [core]
# complexity: {time: "O((V + E) log V)", space: "O(V + E)"}
# prompt: Given n nodes 0..n-1 and weighted directed edges (u, v, w), return the
#   shortest distance from src to every node (inf if unreachable).
# notes: Skip stale heap entries with `if d > dist[u]: continue`.
# ---
import heapq
from collections import defaultdict


# @type-start
def dijkstra(n: int, edges: list[tuple[int, int, int]], src: int) -> list[float]:
    adj = defaultdict(list)
    for u, v, w in edges:
        adj[u].append((v, w))
    dist = [float("inf")] * n
    dist[src] = 0
    heap = [(0, src)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (dist[v], v))
    return dist


# @type-end


# @tests
def test_dijkstra():
    edges = [(0, 1, 4), (0, 2, 1), (2, 1, 2), (1, 3, 1)]
    assert dijkstra(4, edges, 0) == [0, 3, 1, 4]
    assert dijkstra(2, [], 0) == [0, float("inf")]
    assert dijkstra(1, [], 0) == [0]
```

Here the imports run but are not typed, because they sit outside `@type-start`/`@type-end`. Move the markers to include them if the imports are part of what you want to practise.

## The header

The file starts with a line `# ---` and the header ends at the next `# ---`. Every header line is `# ` plus content (an empty `#` line is allowed). A line `key: value` starts a field; lines that start with extra spaces (`#   more text`) continue the previous field.

- **Free-text fields** `title`, `prompt`, `notes`: the value is the raw text, continuation lines joined with single spaces. Colons, backticks and brackets are fine (`notes: use \`if d > dist[u]: continue\``). To keep leading/trailing spaces or write escapes, wrap the whole value in double quotes; it is then read as a JSON string.
- **All other fields** are YAML (1.1), usually flow style: `topics: [graph, heap]`, `complexity: {time: "O(n)", space: "O(1)"}`. `items` may use a block list (see below). Quote strings that contain `:`, `#`, `,` or brackets.

| Field | Required | Value |
|---|---|---|
| `id` | yes | unique, stable, dotted lowercase-kebab: `ds.union-find`. History is keyed by id: renaming or moving the file keeps history, changing the id does not. |
| `title` | yes | text |
| `kind` | yes | `idiom`, `gotcha`, `boilerplate`, `data-structure`, `algorithm`, `pattern`, `problem`, `drill`; must match the folder |
| `topics` | yes | non-empty list from `_vocab.yaml` `topics` |
| `difficulty` | yes | `easy`, `medium`, `hard` |
| `patterns` | no | list from `_vocab.yaml` `patterns` |
| `structures` | no | list from `_vocab.yaml` `structures` |
| `sources` | no | list from `_vocab.yaml` `sources` (`core`, `neetcode-150`, `blind-75`, `grind-75`, `leetcode`, `custom`) |
| `tags` | no | free-form list |
| `leetcode` | problems | `{id: 42, slug: trapping-rain-water}` |
| `complexity` | no (expected) | `{time: "...", space: "..."}` |
| `prompt` | problems | short task in **our own words**, ≤ 400 characters; shown at fade level 3 and on results |
| `notes` | no (expected) | the key insight or trap; shown on results and optionally as a hint |
| `variant_of` | no | id of the main version (for alternatives such as a brute-force variant) |
| `related` | no | ids of related snippets |
| `items` | multi-item files | see below |
| `drill_type` | drills | `write`, `predict`, `fix`, `translate` (a drill file's default for its items); on a problem only `resolve` (a re-solve variant) |
| `recall` | no | `true`: recall-first, fade 3 with the prompt from the first attempt (drills are always recall-first); required on a `resolve` variant |

Unknown fields are errors (they are usually typos).

## Region markers

Markers are comment lines of exactly `# @name` (indentation in front is fine, since `ruff format` indents comments inside blocks). Anything that looks like a marker but isn't one (`# @typestart`, `#@tests`) is an error.

| Marker | Meaning |
|---|---|
| `# @type-start` / `# @type-end` | The code you type. Without them, everything between the header and `# @tests` is typed. |
| `# @prefill-start` / `# @prefill-end` | Optional, read-only lines shown before typing starts (e.g. `class Solution:` and the method signature). `# @prefill-end` must be **directly** followed by `# @type-start`. |
| `# @tests` | Required. Everything after it is never shown; the validator runs it. |
| `# @item <id>` | Starts one unit in a multi-item file (see below). |

Code outside the regions (imports, helpers, setup for tests) runs during validation but is never shown.

How a region becomes the target text:

1. trailing whitespace is removed from every line and tabs become 4 spaces;
2. blank lines at the start and end of the region are dropped (blank lines inside are kept);
3. the common indentation of the region (together with its prefill, if any) is removed. A region inside a method body therefore stays indented relative to its prefill, while a region inside a class without prefill is dedented to column 0.

### Prefill example (problems)

```python
from typing import List


# @prefill-start
class Solution:
    def trap(self, height: List[int]) -> int:
        # @prefill-end
        # @type-start
        l, r = 0, len(height) - 1
        ...
        return res


# @type-end
```

The editor starts with the two prefill lines (read-only) and you type the body, already indented by 8 spaces. With the user setting "prefill off" you type the prefill too.

## Multi-item files

For idioms and gotchas, where several one-liners belong together. Each `# @item <id>` block, up to the next `# @item` or `# @tests`, is a separate practice unit with the id `<file id>.<item id>`.

```python
# ---
# id: py.heapq
# title: heapq essentials
# kind: idiom
# topics: [heap, collections]
# structures: [heap]
# difficulty: easy
# notes: heapq is a min-heap over a plain list; push (priority, tiebreak, item) tuples.
# items:
#   - {id: push-pop, title: Push and pop}
#   - {id: max-heap, title: Max-heap via negation, tags: [gotcha]}
#   - {id: tiebreak, title: Tuple tie-breaker with counter, difficulty: medium}
# ---
import heapq
from itertools import count

# @item push-pop
h = []
heapq.heappush(h, 3)
heapq.heappush(h, 1)
smallest = heapq.heappop(h)

# @item max-heap
...

# @tests
def test_push_pop():
    assert smallest == 1
    ...
```

- `items` lists every item in file order: `id` (a slug) and `title` are required; any of `difficulty`, `topics`, `patterns`, `structures`, `sources`, `tags`, `leetcode`, `complexity`, `prompt`, `notes`, `related` override the file's value (lists are replaced, not merged). Items in YAML flow style follow YAML quoting rules.
- The ids of the `# @item` markers must match `items` exactly, in order.
- Multi-item files can't use type or prefill markers.
- The whole file runs top to bottom during validation, so items can build on each other and the tests can check every item's result.

## Tests

Everything after `# @tests`. The validator runs each file in its own Python process (10 s timeout) and calls every top-level `test_*` function in order.

- At least **3 `assert` statements** per file, and meaningful ones: cover edge cases that matter for the snippet (empty input, single element, duplicates, negatives, disconnected graphs, cycles, ties, …).
- Tests may use anything from the standard library. No third-party packages.
- Examples for problems are written by us, not copied from LeetCode.

## Authored cloze blanks (Phase 2, P2-3)

Cloze mode ("fill in the blanks") picks blanks by strategy; authors can also mark handpicked blanks. The file stays valid Python either way.

- **Whole line:** a trailing `# @blank` comment on a typed line (two spaces before the `#`, as ruff formats it). The marker is never part of the target: it is stripped in every mode, so it never changes what you type or the snippet's hash.

  ```python
          heapq.heappush(heap, (d, v))  # @blank
  ```

- **Substrings:** a header key `blanks:` lists text to blank, every occurrence inside the typed region (only whole tokens: `heappush` never matches inside `heappushpop`). Items can have their own `blanks:` (else they use the file's).

  ```python
  # blanks: ["key=lambda x: (-x[1], x[0])", "heapq.heappush"]
  ```

- Rules both parsers enforce: each listed substring must occur in the typed code as whole tokens; brackets and quotes inside a blank (or a `# @blank` line) must be balanced, so a blank never leaves a pair half typed; `# @blank` marks typed lines only, never the prefill. Pick the **key lines**: the recurrence, the heap push with its tuple, the loop condition, the `key=` lambda, the line people get wrong.

## Randomised cross-checks (Phase 2, P2-7)

Wherever a brute-force answer is easy to write, a problem's tests also compare the solution against it on random inputs. The validator recognises a cross-check by three things in the tests section, and reports `cross-checks: N of M problem file(s)` (`--crosschecks` lists them):

1. a reference function whose name starts with `brute` (defined in the tests section, obviously correct, slow is fine);
2. a seeded generator: `rng = random.Random(<int>)` (or `random.seed(<int>)`);
3. a loop `for _ in range(N)` with a literal `N >= 200`.

```python
def brute_max_profit(prices):
    return max([0] + [b - a for i, a in enumerate(prices) for b in prices[i + 1 :]])


def test_random_against_brute():
    rng = random.Random(150)
    for _ in range(300):
        prices = [rng.randint(0, 20) for _ in range(rng.randint(0, 8))]
        assert Solution().maxProfit(prices) == brute_max_profit(prices)
```

Keep inputs small (the whole file has a 10 s budget). `import random` goes at the top of the file with the other imports.

## Drills (Phase 2.5)

> **Retired from `content/` by the question track (S6).** Every drill became a question in a concept file under `content/questions/python/<set>/`, keeping its item id (`docs/QUESTION_FORMAT.md`; `content/questions/_migration.yaml` maps the old drill ids, so drill attempts in your history still count). New recall tasks are questions (skill `add-question`). The drill format below stays because the engine still reads it: three sets live on as e2e fixtures (`e2e/fixtures/content/drills/`).

Short recall tasks typed from memory (`docs/sources/python-syntax-drills.md`). One multi-item file per set under `content/drills/`, numbered for curriculum order (`01_strings_basics.py`); the file is the set and its title is the set's name. Every item needs a `prompt`, a `drill_type` (its own or the file's) and at least one automatic check.

```python
# ---
# id: drill.strings
# title: "Strings: basics"
# kind: drill
# topics: [string]
# difficulty: easy
# drill_type: write
# items:
#   - id: reverse
#     title: Reverse a string
#     prompt: Reverse `s`.
#     expect: "'dlroW ,olleH'"
#     tags: [seed]
#     notes: A slice with step -1 walks backwards; O(n).
#   - id: floor-negative
#     title: Floor division of a negative number
#     drill_type: predict
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       -7 // 2
#       ```
#     expect: "-4"
# ---
from collections import Counter

# @item reverse
# @setup
s = "Hello, World"
# @answer
s[::-1]
# @alt
"".join(reversed(s))

# @item floor-negative
-4

# @tests
```

- **Item code.** An item's block holds its answer. `# @setup` (first thing after `# @item`) starts setup code shown **locked above** the answer (never typed; it is the unit's prefill and is shown even with "prefill off"); `# @answer` ends it. Each `# @alt` starts an **accepted alternative** (at most 4): any of them completes the item. An alternative may not repeat another answer or be a prefix of one, in either quote style (that one would complete first). Code before the first `# @item` (imports, helper classes) runs before every item but is never shown.
- **Per-item fields** in `items`: `prompt` (required), `drill_type`, `expect` (the value, written exactly as Python's `repr` prints it, as a YAML string: `expect: "'abc'"`, `expect: "[1, 4, 9]"`), `expect_stdout` (the exact text printed, newlines included: `expect_stdout: "4\n3\n"` or a `|` block), `check` (a Python expression that must hold after the answer: `check: grid[1] == [0, 0, 7, 0]`; in it, `rerun(name=value, ...)` runs the same code again on other inputs, after the preamble and with those names in place of the setup, and gives the value of its last expression, or its variables as attributes: `check: rerun(s="Ab 12, c!") == "ab12c"` catches `isalpha` for `isalnum` where the setup has no digit), plus `title`, `difficulty`, `tags`, `notes` and the other item keys. Item prompts are YAML, so a `|-` block keeps line breaks and fenced code.
- **Types.** `write`: a task, you type the code. `predict`: the prompt shows code in a fenced block, you type its result as a literal (the answer is that literal; `expect` says the same as `repr` prints it). `fix`: buggy code in the prompt, you type the corrected code. `translate`: working code in one style, you type it in the style asked for. `resolve` (problems only): a whole solution from a blank editor in a named style, with `variant_of`, `recall: true`, a prefill and its own tests.
- **Prompts** pin down the form when the technique is the point ("using `.get`", "one expression"); alternatives are for genuinely equivalent forms. Inline backticks and fenced blocks render as code in the app.
- **Checks (validator, `tools/drill_runner.py`).** Each item runs in a fresh namespace: preamble, setup, then the answer, and separately each alternative. With `expect` the answer must end in an expression whose value equals `ast.literal_eval(expect)` with the same type at every level (`[1, 2]` is not `[1.0, 2.0]`; dict items in the order they print) and, for a string, `repr` exactly; with `expect_stdout` the printed text must match exactly; a `check` must be true. A `predict` answer must be a literal and the prompt's code, run the same way, must evaluate to it (compared the same strict way). Process-wide state an item changes (the recursion limit, `sys.stdin`) is put back before the next item. A `fix` item's buggy code (the prompt's block) must fail the checks (or raise) and the answer must pass. A `translate` item's original must pass the same checks, give the same value when both end in an expression, and differ from the answer. A `resolve` variant also passes its canonical problem's `test_*` functions (run with the variant's classes in place of the canonical ones). `test_*` functions are optional in drill files; when present the file also runs top to bottom.
- **Accepted quote style.** The app also accepts `'` or `"` for any string literal without a quote inside (setting "accept either quote style", on by default, every snippet), so answers keep the house style (`ruff format`, double quotes).

## What the validator checks (`pnpm validate`)

1. The file compiles.
2. All `test_*` functions pass (own subprocess, 10 s timeout), and there is at least one.
3. Header and regions as described above: required fields, vocabulary, kind matches folder, ids unique across the repo (file ids and item ids), `variant_of`/`related` point at existing ids, markers paired and ordered, prefill directly before the typed region, `items` match the `# @item` markers.
4. Style: LF, final newline, no tabs, no trailing whitespace, indentation in multiples of 4, `ruff format --check` clean, and **no comments inside a typed region** except `# why: …` comments (explanations belong in `notes`).
5. Tests contain at least 3 asserts.
6. Prompts: every problem has one, ≤ 400 characters, and none contain tell-tale copied phrasing (`Example 1`, `Constraints:`, `Input:`, `Given an integer array nums`, …; full list in the validator).
7. Phase 2: every problem has a prefill; authored blanks occur and are balanced (above); `# @blank` is the only comment besides `# why:` allowed in a typed region. The report ends with the cross-check count.
8. Phase 2.5: drill files and items (above): the markers in order, a prompt, a drill type and a check per item, alternatives that are distinct and never prefixes of each other; every item's checks run in its own namespace (`tools/drill_runner.py`); `resolve` variants pass their canonical problem's tests. Drill files need no `test_*` functions.

Validate one file: `node tools/run_python.mjs tools/validate_snippets.py content/python/heapq_basics.py`. Inspect what the parser extracts: add `--dump`.

## In the app

The running app picks up added, edited and deleted files live (no restart). A file with any problem is left out of the library and listed in the "content problems" panel with its file, line and reason.

Derived per unit (never written by hand): category and folder path, typed lines, characters, characters without leading indentation (used for CPM), whether it has a prefill, the file's modified time, and a content hash (SHA-256 of prefill + target) stored with each attempt so stats can tell when a snippet changed.

## Decks (file-based practice presets)

A deck is a saved practice setup kept in the repo: `content/decks/<name>.yaml`. It shows up with the practice presets (setup drawer, Settings, command palette) as a read-only "file deck" (id `deck-<name>`); duplicate it in Settings to get an editable copy.

```yaml
name: Graphs
description: BFS, DFS, shortest paths, topological order, union-find
setup:
  topic: [graph, shortest-path, topological-order, union-find]
  sort: weakest
  size: 10
```

- Keys: `name` (required), `description` (optional), `setup` (optional; empty means the default setup). Nothing else.
- `setup` uses **the practice URL's keys**, so a bookmarked setup and a deck are the same thing: copy the query of a setup you like into a deck. A list is a comma list (`topic: [graph, heap]` = `topic=graph,heap`); a `-` prefix excludes (`kind: [algorithm, -problem]`); `.all: 1` switches a chip group to "all of" (`topic.all: 1`); ranges are `min-max`, `min-` or `-max` (`lines: 2-10`); booleans are `1`/`0` (`prefill: 0`).
- Common keys: `kind`, `path`, `topic`, `pattern`, `struct`, `tag`, `diff`, `src`, `num`, `lines`, `chars`, `q` (search), `ids`, `practised` (`never`/`practised`), `starred`, `flagged`, `hidden` (`yes`/`any`), `sort` (`random`, `weighted-random`, `weakest`, `least-recent`, `never-first`, `shortest`, `longest`, `difficulty`, `curriculum`, `alphabetical`), `seed`, `size` (`10`, `20m` for minutes, `all`), `repeat`, `until` (accuracy %), `fade` (`auto`, `0`–`3`), `mode` (`strict`/`free`), `preset` (editor preset id), `look` (appearance preset id), `prefill`, `notes` (`before`/`after`/`off`), `promptpanel`. The full list is `SETUP_KEYS` in `app/src/content/setup-url.ts`.
- Decks reload live like snippets. A deck with an unknown key or bad YAML is left out and listed under "content problems".
