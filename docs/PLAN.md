# MyMonkeyType: Plan (Phase 1 build + roadmap)

*Status: approved, 2026-11-26. This is the source for the Claude Code build prompt.*

---

## 0. Summary

A **hard fork of Monkeytype, rebuilt as a code-typing and code-recall trainer for coding interviews**. You type into a **real Monaco editor** (the editor inside VS Code, LeetCode and CoderPad), with the target code shown as ghost text, so every keystroke builds the same habits you will use in an interview. Monkeytype gives us its look and feel (187 theme palettes, fonts, sounds, caret styles, focus mode, minimalism). The engine, the content system and the UI are all new.

**Core loop:** pick what to practise (rich filters or a saved preset), type it with any amount of the code hidden (fade levels), see the results (time, accuracy, error and hesitation heatmap, notes), and let mastery move you to the next fade level automatically.

**Ground rules**
- Personal and local only: one command or a double-click to start, no accounts, no backend services, no network needed at runtime.
- Everything is automated: Claude Code builds, tests and fixes it, and checks it in the real browser. The user only practises.
- Content is plain files: adding, editing or tagging snippets never requires touching app code, and every snippet is proven correct by tests.

---

## 1. Settled decisions

| # | Decision | Choice |
|---|---|---|
| D1/N1 | Base | **A new app in the repo**: Monkeytype's frontend and backend are removed, and its themes, fonts and sounds are brought over and restyled. |
| D2 | Upstream | **Hard fork.** No upstream syncing. Keep the GPL-3.0 LICENSE and credit Monkeytype in the README. |
| D3/N2 | Editing | **Monaco editor**, behaving like VS Code (auto-indent, auto-dedent, auto-close and overtype, indent-aware Backspace, and so on). |
| N3 | Editor behaviour | Every behaviour can be switched on or off. Built-in presets: **LeetCode** (default, autocomplete off), **VS Code**, **Plain**. You can save your own presets. |
| N4 | Look | **Monkeytype-style editor** by default. A **pure VS Code look** is also available, along with every theme. You can switch at any time and save presets. |
| D4 | Mistakes | **Strict** and **Free** modes are both implemented, and you can switch between them. |
| D5 | Content format | **One real `.py` file per snippet** (or per group of idioms) with a YAML comment header, region markers and tests in the same file. |
| D6/N5 | Selection | A **comprehensive point-and-click filter, sort and session UI** (no query language for you to write), with saveable practice presets, bookmarkable URLs and quick picks. |
| D7 | History | A **local file** (`data/history.jsonl`) written through a small dev-server API. Settings, presets and stars are stored in `data/user.json`. |
| D8 | Fading | **In Phase 1**: levels 0 to 3, plus automatic progression. |
| D9/N6 | Content | Claude Code writes the snippets to one style guide, with tests. Phase 1 has **about 100 snippets across every category**; the rest comes in an automated content phase. |
| D10 | Testing | Claude Code runs unit, property, Python validation and Playwright tests at every milestone. **Claude in Chrome** does the final acceptance check in the user's real Chrome (with extensions). |

Extra decisions made while planning (all can be overridden; see §14):
- **Stack:** React 19, TypeScript, Vite, Zustand (state), Tailwind v4, and `monaco-editor` as a local ES module (**no CDN loader**). React is chosen over Solid because Claude Code is most reliable with it, and nothing from Monkeytype's Solid code is being reused anyway.
- **Single-package repo** (no turbo or monorepo), using pnpm and Node 24, matching what is already installed.
- **Fixed port 4545** with `strictPort`. If an instance is already running, the start script opens the browser instead of starting a second server.
- **Problem signatures are pre-filled** (as on LeetCode) when a snippet defines one, and this can be turned off.

---

## 2. Repository layout (after the reset)

```
MyMonkeyType/
├─ app/                     # React + Vite app
│  ├─ index.html
│  ├─ vite.config.ts        # includes content plugin + data API plugin
│  └─ src/
│     ├─ engine/            # pure TS: evaluate(), fade masks, metrics — no React, no Monaco
│     ├─ editor/            # Monaco integration: setup, ghost layer, guards, python lang config
│     ├─ content/           # snippet types, client-side index, filter/sort engine
│     ├─ practice/          # session runner, queue, results, mastery
│     ├─ presets/           # editor / appearance / practice presets
│     ├─ theme/             # palettes → CSS vars + Monaco themes
│     ├─ ui/                # pages, components, command palette
│     ├─ data/              # API client for history + user state
│     └─ assets/            # fonts, sounds (copied from Monkeytype)
├─ content/                 # THE SNIPPETS (.py), folder = category
│  ├─ python/  gotchas/  boilerplate/  data-structures/
│  ├─ algorithms/  patterns/  problems/
│  └─ decks/                # optional file-based practice presets (.yaml)
├─ data/                    # user data (history.jsonl, user.json, backups/)
├─ tools/
│  ├─ validate_snippets.py  # compile + run tests + metadata + style checks
│  └─ import_monkeytype_assets.ts  # one-off asset extraction (kept for reproducibility)
├─ e2e/                     # Playwright tests + keystroke planner
├─ docs/
│  ├─ CONTENT_FORMAT.md     # snippet file spec
│  ├─ STYLE_GUIDE.md        # coding conventions for all snippets
│  └─ ARCHITECTURE.md
├─ .claude/
│  ├─ launch.json           # points the CC preview at port 4545
│  └─ skills/               # add-snippet, content-batch, validate-content
├─ CLAUDE.md                # project rules for future CC sessions
├─ start.cmd / start.ps1    # one-click start
├─ README.md  LICENSE (GPL-3.0, Monkeytype attribution)
```

**Removed:** `frontend/`, `backend/`, `packages/`, `docker/`, Monkeytype's `docs/`, its GitHub workflows (so nothing tries to run CI against Monkeytype's setup), its Firebase config, and all ads, analytics, Sentry, reCAPTCHA and cookie-banner code. Assets are extracted **before** deletion. Git history is kept.

**Assets brought over from Monkeytype:**
- **Theme palettes:** `frontend/src/ts/constants/themes.ts` (187 themes, each with `bg, main, caret, sub, subAlt, text, error, errorExtra, colorfulError, colorfulErrorExtra`) converted to `app/src/theme/palettes.json`. Some themes also have animated or custom CSS in `frontend/static/themes/*.css`; these are imported where it's simple, otherwise the theme falls back to its palette (noted as a known gap).
- **Fonts:** `frontend/static/webfonts/*.woff2`, all monospace fonts at minimum (JetBrains Mono, Fira Code, Cascadia Mono, Source Code Pro, Roboto Mono, IBM Plex Mono, Iosevka, Hack, Commit Mono, Geist Mono, …), plus Lexend Deca and Roboto Mono for the UI chrome.
- **Sounds:** `frontend/static/sounds/click*` and `error*` sets.
- **Caret styles:** reimplemented (line, block, outline, underline, plus a smooth-caret animation option) using `frontend/src/styles/caret.scss` as visual reference.

**Rule learned from today's blank page:** no URL, file or folder name may contain `ads`, `analytics`, `track`, `telemetry`, `sentry` or similar words that ad blockers match. The final acceptance check runs in the real Chrome with the user's extensions enabled.

---

## 3. Content system

### 3.1 Categories (folder = category)

| Folder | `kind` | What goes there |
|---|---|---|
| `python/` | `idiom` | comprehensions, lambdas, sorting with keys, `collections`, `heapq`, `bisect`, `itertools`, `functools`, strings, math, slicing, typing |
| `gotchas/` | `gotcha` | Python traps that break interview code (the correct form is what you type; notes explain the trap) |
| `boilerplate/` | `boilerplate` | `class Solution`, `ListNode`/`TreeNode`, build-tree-from-list, imports, guard clauses |
| `data-structures/` | `data-structure` | union-find, trie, segment tree, Fenwick, LRU, heap from scratch, monotonic stack/deque, linked-list ops |
| `algorithms/` | `algorithm` | graphs, searching/sorting, strings, math, tree traversals |
| `patterns/` | `pattern` | reusable templates (sliding window, two pointers, binary search on answer, backtracking, DP families, …) |
| `problems/` | `problem` | full solutions to named problems (NeetCode 150 first), with a short prompt in our own words |

Subfolders are allowed (for example `algorithms/graph/`). The folder path becomes a filterable "path" facet.

### 3.2 File format (spec for `docs/CONTENT_FORMAT.md`)

**Single-snippet file:**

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
```

**Region markers**
- `# @type-start` / `# @type-end`: the code you type. If absent, everything between the header and `# @tests` is typed. Whether imports are typed is decided per snippet by where the markers go.
- `# @prefill-start` / `# @prefill-end` (optional, immediately before the typed region): read-only lines placed in the editor before typing starts, such as the LeetCode `class Solution:` and method signature. You can't edit them, and auto-indent continues naturally from them. A user setting turns prefill off, in which case you type it too.
- `# @tests`: everything after this marker is never shown. It is run by the validator.
- Any other code outside the regions (helpers, imports for the tests) is executed but never shown.

**Multi-item file** (for idioms and gotchas, where one-liners belong together):

```python
# ---
# id: py.heapq
# title: heapq essentials
# kind: idiom
# topics: [heap]
# structures: [heap]
# difficulty: easy
# items:
#   - {id: push-pop, title: Push and pop}
#   - {id: max-heap, title: Max-heap via negation, tags: [gotcha]}
#   - {id: tiebreak, title: Tuple tie-breaker with counter, difficulty: medium}
# ---
import heapq

# @item push-pop
h = []
heapq.heappush(h, 3)
smallest = heapq.heappop(h)

# @item max-heap
heapq.heappush(h, -5)
largest = -heapq.heappop(h)
...
# @tests
...
```

Each `@item` block (up to the next marker) is a separate practice unit with the id `py.heapq.push-pop`. Items inherit the file's metadata, and each entry in `items` can override fields. The whole file runs top to bottom in validation.

**Metadata fields**

| Field | Req. | Type / values |
|---|---|---|
| `id` | ✓ | stable, unique, dotted (`ds.union-find`). **History is keyed by id**, so renaming or moving a file never loses history. |
| `title` | ✓ | string |
| `kind` | ✓ | `idiom \| gotcha \| boilerplate \| data-structure \| algorithm \| pattern \| problem` |
| `topics` | ✓ | list (`array, string, hashing, graph, tree, heap, dp, …`); controlled vocabulary in `content/_vocab.yaml` |
| `patterns` | | list (`sliding-window, two-pointers, bfs, dfs, backtracking, binary-search, monotonic-stack, prefix-sum, union-find, topo-sort, greedy, dp-1d, dp-2d, knapsack, interval, bit-manip, …`) |
| `structures` | | list (`heap, deque, trie, hashmap, set, stack, linked-list, adjacency-list, matrix, …`) |
| `difficulty` | ✓ | `easy \| medium \| hard` |
| `sources` | | list (`core, neetcode-150, blind-75, grind-75, custom, …`) |
| `leetcode` | problems | `{id: 42, slug: trapping-rain-water}` |
| `complexity` | | `{time, space}` |
| `prompt` | problems ✓ | short task description **in our own words** (never copied from LeetCode); shown at fade 3 and on results |
| `notes` | | key insight or trap; shown on results and optionally as a hint |
| `tags` | | free-form extras |
| `variant_of` | | id of the main version (for example a brute-force variant) |
| `related` | | ids of related snippets |

**Derived by the indexer (not written by hand):** category and path, number of typed lines and characters, number of typed characters excluding leading indentation, whether it has a prefill, file modified time, and a content hash. The hash is stored with each attempt so the stats can tell when a snippet changed.

### 3.3 Indexing and live reload

A Vite plugin (`content-plugin`) scans `content/**/*.py`, parses headers and regions, checks them against a schema, and serves a `virtual:snippets` module. Editing, adding or deleting a file reloads the index **live**, so new snippets show up without a restart. A broken file never crashes the app. It is left out of the index and listed in a dismissible "Content problems" panel with the file, line and reason.

### 3.4 Validator (`tools/validate_snippets.py`, run with `pnpm validate`)

For every file it checks:
1. It compiles (`py_compile`).
2. The tests pass (each file runs in its own subprocess with a timeout; all `test_*` functions are called).
3. The metadata is valid: required fields present, vocabulary terms known, ids unique across the whole repo, `items` match the `@item` markers, region markers balanced and in the right order, prefill directly before the typed region.
4. Style: 4-space indentation only, no tabs, no trailing whitespace, LF line endings, final newline, `ruff format --check` clean (ruff is installed automatically), and no comments inside the typed region except allowed "why" comments (configurable).
5. Prompt rules: every `problem` has a `prompt`; prompts are short and don't look like copied text (a length cap plus a check against a list of known LeetCode phrasing).

The output is a readable report and a non-zero exit code on failure. **Python 3.11 or newer is required.** The start script and Claude Code detect `py` or `python` and install Python via `winget` if it's missing.

### 3.5 Style guide (`docs/STYLE_GUIDE.md`), for consistent muscle memory

- **Names:**
  - two pointers `l, r`; binary search `lo, hi, mid`
  - result `res`; visited `seen`; queue `q`; heap `heap`; graph `adj`
  - grid `grid`, `rows, cols`, `r, c` with `dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]`
  - DP table `dp`; memoised helper `dfs` with `@cache`
- **Problems:** follow LeetCode's signature style (`class Solution:`, `from typing import List, Optional`, `def f(self, nums: List[int]) -> int:`). The signature is usually the prefill.
- **Everything else:** built-in generics (`list[int]`), and functions rather than classes unless the data structure is a class.
- Double quotes, f-strings, `float("inf")` (not `math.inf`, to keep it consistent), `deque` for queues, never `list.pop(0)`.
- Comments inside the typed region are minimal. Explanations go in `notes`.
- One canonical solution per problem. Alternatives are separate snippets with `variant_of`.

### 3.6 Phase 1 content target: about 100 practice units, every category represented

| Category | Target | Must include |
|---|---|---|
| python | ~25 units in ~10 files | comprehensions (list/dict/set/nested/conditional), `sorted` with lambda and multi-key, `cmp_to_key`, `Counter` (`most_common`, arithmetic), `defaultdict`, `deque` (`popleft`, `rotate`, `maxlen`), `heapq` (push/pop/heapify/nlargest/pushpop, max-heap, tie-breaker), `bisect` (left/right/insort/key), `itertools` (accumulate, pairwise, combinations, permutations, product, groupby, chain), `functools` (cache, reduce, partial), `zip(*grid)`, `enumerate`, string ops (join/split/ord/chr/isalnum), `divmod`, `math` (gcd, comb, isqrt), set ops, `dict.get`/`setdefault`, slicing, `any`/`all`, walrus, `nonlocal`, 2-D grid init, bit ops (`bit_count`, `x & -x`) |
| gotchas | ~8 | `[[0]*n]*m`, mutable default args, min-heap negation, `//` vs `int(a / b)` with negatives, shallow copy, mutating while iterating, recursion limit, string concatenation in loops |
| boilerplate | ~6 | `Solution` wrapper, `ListNode`, `TreeNode`, build tree from a level-order list, linked list from a list, graph `Node` with neighbours |
| data-structures | ~12 | union-find (path compression + rank), trie, segment tree (sum, point update, range query), Fenwick tree, LRU cache (OrderedDict and dict + doubly linked list), min-stack, heap from scratch, monotonic stack, monotonic deque, linked list (reverse, merge, middle, cycle), BST insert/delete |
| algorithms | ~20 | BFS (graph and grid), multi-source BFS, DFS (recursive and iterative), Dijkstra, Bellman-Ford, Floyd-Warshall, topological sort (Kahn's and DFS), Prim, Kruskal, cycle detection, bipartite check, binary search (lower/upper bound), quickselect, quicksort, merge sort, heapsort, KMP, sieve, fast power, iterative tree traversals, level order |
| patterns | ~15 | sliding window (fixed and variable), two pointers (opposite ends and same direction), fast/slow pointers, prefix sum + hashmap, binary search on the answer, backtracking (subsets, permutations, combinations), DP (1-D, 2-D grid, 0/1 knapsack, unbounded knapsack, LIS, LCS, memoised DFS), merge intervals, top-k with heap |
| problems | ~20 | the long or hard NeetCode 150 problems first: Trapping Rain Water, Largest Rectangle in Histogram, Minimum Window Substring, Sliding Window Maximum, Merge k Sorted Lists, Reverse Nodes in k-Group, LRU Cache, Word Search II, Find Median from Data Stream, Serialize/Deserialize Binary Tree, Alien Dictionary, Course Schedule II, Word Ladder, Network Delay Time, Cheapest Flights Within K Stops, Edit Distance, Burst Balloons, Regular Expression Matching, N-Queens, Median of Two Sorted Arrays |

---

## 4. The typing engine (the core; built and tested first)

### 4.1 How it works

- **Target `T`:** the typed region, normalised (LF, no trailing whitespace on any line, 4-space indents).
- **Document `D`:** what is in the Monaco editor (prefill + what you typed).
- **Ghost layer:** shows the rest of `T`, dimmed, exactly where the characters will go. Fade levels hide parts of it.
- After every change, a **pure function** `evaluate(D, cursor, T, profile) → {status, progressIndex, errors[], pendingAutoClose}` decides whether you're on track. It lives in `engine/`, separate from Monaco and React, so it can be unit- and property-tested heavily.

### 4.2 "On track" rule (the hard part, written precisely)

`D` is on track if and only if, after normalisation:
1. Every **completed line** before the cursor line, with trailing whitespace removed, equals the matching line of `T`.
2. On the cursor line, the text before the cursor is a prefix of the target line. **Exception:** while the line contains only whitespace, any amount of indentation counts as pending, not an error. This covers auto-indent that you still need to dedent with Backspace, or auto-dedent that already happened.
3. The text after the cursor on the cursor line consists only of **pending auto-closed characters** (`) ] } ' "`), and each of them matches what `T` needs later on that line, in order (a stack of open brackets).
4. There is nothing after the cursor line except lines that are empty or whitespace-only (from Enter splitting a bracket pair, for example). These are reconciled the same way.

Completion is when the normalised `D` equals `T`, with no pending auto-closes left. Edge cases to cover with tests:
- Enter between `()`, `[]` or `{}` (Monaco splits the pair).
- Typing over an auto-closed bracket.
- Backspace on an empty auto-closed pair (Monaco deletes both).
- Auto-dedent on `else:`, `elif`, `except`, `finally`, and after `return`, `pass`, `break`, `continue` and `raise`.
- Blank lines between functions.
- Quotes inside strings.
- Long lines wrapped across several lines in parentheses.
- Ctrl+Backspace, Ctrl+Delete, Home and End.
- Undo and redo.

### 4.3 Mistake modes

- **Strict:** an edit that makes `D` go off track is **reverted immediately** (the inverse edit is applied, not undo, to keep undo history clean). The error is recorded at that target position, and the caret flashes with an optional error sound. The setting "require correct character to continue" is on by default.
- **Free:** the edit is kept, and the wrong range is underlined in the error colour. You fix it with Backspace (or any normal editing). The snippet completes when `D` equals `T`. **`Ctrl+Enter` submits anyway**, and the attempt is scored on the difference. Errors are counted when they're made, not only those left at the end (like Monkeytype's accuracy versus raw score).

### 4.4 Monaco setup

- **Python language rules matching VS Code:** copy VS Code's built-in Python `language-configuration.json` rules (brackets, auto-closing pairs, `onEnterRules`, `indentationRules`) into Monaco, so auto-indent and auto-dedent behave exactly like VS Code, rather than relying on Monaco's simpler built-in Python rules.
- **Turned off for cheating and noise:** paste and drag-drop (blocked; counted as attempts), the find/replace widget, F1 and Monaco's command palette, hover, parameter hints, code lens, folding UI, the minimap (optional in the VS Code look), multi-cursor shortcuts, and the right-click menu.
- **Suggestions:** off in the LeetCode and Plain presets. In the VS Code preset they are an option (word-based only; no language server).
- **Offline workers:** Monaco's editor worker is bundled locally via Vite's `?worker` imports, with no CDN.
- **Ghost layer approach:** decided by a **spike in milestone M2**, choosing the first option that passes the alignment tests:
  1. **Underlay editor:** a second, read-only Monaco instance behind a transparent editable one, with identical options and synced scrolling. Fade is applied by decorating the ghost text as transparent or as placeholder blocks.
  2. **Decorations:** `injectedText` on the cursor line plus view zones or decorations for the following lines.
  - **Acceptance:** ghost characters line up pixel-for-pixel with the characters you type, across all fonts, sizes, ligature settings, long lines and scrolling.
- **Font ligatures:** off by default; they would hide individual symbols you need to see.

### 4.5 Fade levels

Hidden characters are still the target. Typing is checked exactly the same way, so you are recalling rather than copying.

| Level | Visible ghost |
|---|---|
| 0 | everything |
| 1 | about 35% of non-trivial lines hidden (a random seed per attempt; never the first line) |
| 2 | **outline only:** `def`/`class` lines and control-flow headers (`for`, `while`, `if`, `elif`, `else`, `try`, `with`, `return`) are visible; bodies are hidden |
| 3 | nothing; only the prompt panel (problems and patterns) or the title and signature are shown |

- **"Show shape of hidden code"** (toggle): hidden lines appear as faint bars of the right length and indentation instead of empty space.
- **Hint** (default `Ctrl+;`): reveals the next token. Pressing it twice in a row reveals the rest of the line. Hints are counted and stop that attempt from counting towards mastery.
- **Auto fade** (default): the next attempt uses the highest level you've mastered plus one. You can also set a fixed level for a session.

### 4.6 What each attempt records

- Active time in ms. The timer starts on the first keystroke and pauses on window blur or after N seconds idle (default 10s, configurable).
- **Effective characters:** characters in `T` excluding leading indentation, giving **CPM**, plus a WPM equivalent (CPM / 5) for familiarity.
- Total keystrokes, error events (target line and column, expected character, typed text, timestamp), accuracy (correct keystrokes / content keystrokes), and Backspace count.
- **Hesitations:** gaps longer than 2s (configurable) before a keystroke, recorded with their position. These mark recall gaps, especially in fade modes.
- Time per line, hints used (with positions), fade level, error mode, editor preset id, whether prefill was used, snippet content hash, and whether the attempt was completed or submitted with mistakes.

---

## 5. Practice: selection, sessions and presets

### 5.1 The practice setup panel (a drawer opened from the home page)

Every filter uses **include / exclude / ignore chips** (click once to include, twice to exclude), plus an **any or all** switch for multi-value fields.

**Content filters**
- Category / kind, folder path
- Topics, patterns, data structures, tags
- Difficulty, sources (NeetCode 150, Blind 75, core, custom, …), problem number range
- Length: typed lines or characters (range sliders)
- Has prompt, has prefill, has variants
- Text search across title, prompt, notes and **code**, so "contains `heapq`" or "uses `bisect`" works
- Specific snippets: pick from the list

**History filters**
- Never practised / practised
- Last practised (before or after a date, or "more than N days ago")
- Attempts (range)
- Best, last and average accuracy (range); best and last CPM (range); best time (range)
- Trend (improving, flat, declining over the last N attempts)
- Mistake rate (errors per 100 characters) and hint usage
- Mastered fade level (0 to 3, or none)
- Starred, flagged "hard for me", hidden (hidden snippets are excluded everywhere unless you explicitly include them)
- Changed since your last attempt (by content hash)

**Sorting:** random, weighted random (biased towards weak snippets), weakest first (a combined score), least recently practised, never practised first, shortest or longest first, difficulty, curriculum order (folder and file order), alphabetical. Plus "due for review" in Phase 2.

**Session settings**
- Size: N snippets, N minutes, or "all matching"
- Repeat each snippet N times; "repeat until it reaches accuracy X%"
- Fade: auto or a fixed level
- Mistake mode, editor preset and appearance preset (each "use current" or a specific one)
- Prefill on/off; show notes before or after; show the prompt panel

**User experience**
- A live count of matching snippets and a preview list as filters change.
- One big **Start** button (or `Enter`).
- **Save as practice preset.**
- The URL updates to match, so any setup can be bookmarked. You never write a query.

**Quick picks** (built-in, one click): Continue last session, Weakest 5, Never practised, Random NeetCode problem, Python idioms sprint, Gotchas review, Today's mix (weighted random, 20 minutes).

**File-based decks:** `content/decks/*.yaml` can define practice presets as files, so Claude Code can create them ("make me a graphs deck").

### 5.2 Session flow

1. **Home page:** the typing screen loaded with the current or last session. A compact bar at the top shows the active preset chips (Monkeytype-style) and opens the setup panel.
2. **Session queue:** a progress indicator ("3 / 10"). You can skip with `Alt+N`, restart with `Alt+R`, or pause with `Esc`.
3. **Results after each snippet:**
   - Time, CPM, accuracy, errors, hints, and the difference from your best and average.
   - A sparkline of past attempts.
   - **The code with a heatmap:** errors in red, hesitations in amber, hint positions marked.
   - The prompt, complexity, notes and related snippets.
   - Actions: retry (same fade), retry at the next fade, star, flag, hide, next.
4. **Session summary:** totals, the weakest snippet, and any mastery changes.

### 5.3 Mastery (Phase 1, simple and transparent)

- Fade level L counts as **mastered** when the last 2 attempts at level L or higher both had accuracy of 95% or more and no hints (both thresholds configurable).
- Mastery (0 to 3) is shown on library cards and drives auto fade.
- **Weakness score** (used for sorting and quick picks), combining: low mastery, low recent accuracy, a high hesitation rate, and time since last practised.

### 5.4 Presets (three kinds, all managed the same way)

| Kind | Contents | Built-ins (read-only) |
|---|---|---|
| **Editor behaviour** | every toggle in §6.1 plus mistake mode | LeetCode (default), VS Code, Plain |
| **Appearance** | layout, theme, syntax colours, font, size, caret, sounds, focus mode, live stats | Monkeytype (default), VS Code |
| **Practice** | filters + sort + session settings, with optional references to an editor and an appearance preset | the quick picks |

All three support: save as, overwrite, rename, duplicate, delete, set as default, quick switching (dropdown and command palette), and export/import as JSON. They are stored in `data/user.json`.

---

## 6. Settings and appearance

### 6.1 Editor behaviour toggles

- **Indentation:** auto-indent on Enter, indent after `:`, auto-dedent for `else`/`elif`/`except`/`finally`, auto-dedent after `return`/`pass`/`break`/`continue`/`raise`, Backspace removes a whole indent level, Tab inserts spaces, tab size (4).
- **Brackets and quotes:** auto-close brackets, auto-close quotes, type over closing characters, auto-surround (off).
- **Assistance:** suggestions (off) and word-based suggestions, bracket-pair colours, matching-bracket highlight, indent guides.
- **Mistakes:** mistake mode (strict/free), error sound, error flash.
- **Hints:** what a hint reveals (token or line).
- **Shortcuts:** all keys configurable (§6.3).

### 6.2 Appearance

- **Monkeytype look (default):** a centred editor column, large font (configurable), line numbers off by default (toggle), current-line highlight in `subAlt`, a minimal top bar that hides in **focus mode** while you type, live stats (timer, CPM, accuracy, progress) in Monkeytype style that can be turned off, and the Monkeytype caret styles with a smooth-caret option.
- **VS Code look:** a full-width editor, gutter with line numbers, Dark+ / Light+ / Monokai / High-Contrast themes, VS Code font defaults (Cascadia Mono, 14 px), an optional minimap, and a status-bar style stats strip.
- **Themes:** all 187 Monkeytype palettes plus the VS Code themes. Each palette is turned into CSS variables for the app and a Monaco theme:
  - background `bg`, text `text`, cursor `caret`, line numbers `sub`, active line number `main`, selection and current line `subAlt`
  - ghost text `sub` at configurable opacity, errors `error` / `errorExtra`
- **Syntax colours:** palette-derived (keywords in `main`, strings and numbers on derived hues, comments in `sub`), VS Code token colours, or off.
- **Fonts:** every imported monospace font, plus size, line height and ligatures (off).
- **Sounds:** the imported click sets, error sounds and volume, each with a preview.
- **Theme picker** with live preview, a random-theme option, and favourites.

### 6.5 Feel and smoothness (a first-class requirement, not polish)

Typing must feel as fluid as Monkeytype: every keystroke appears on the next frame, and nothing jumps, stutters or shifts.

- **Smooth caret (on by default):** the caret glides between positions instead of jumping. It uses Monkeytype's smooth-caret speeds (off, fast, medium, slow; default fast, about 80–100 ms ease-out), implemented as our own caret element or with Monaco's `cursorSmoothCaretAnimation`, whichever is smoother. It doesn't blink while you type and only blinks after about 1 s idle. All caret styles in §6.2 are animated the same way.
- **Smooth scrolling:**
  - In the Monkeytype look, the line you're typing stays at a fixed height (about one third down the editor, configurable). The view glides to follow it; it never jumps by a page.
  - Monaco's `smoothScrolling` is on, and reveals use smooth scrolling.
  - Fade levels and ghost text scroll in exact sync with the editor (no lag between layers).
- **Typed characters:** a character changes from ghost to typed colour on the same frame as the keystroke. An optional subtle fade-in can be turned on in settings (off by default).
- **Errors:** strict-mode rejection flashes the caret or the target character without moving any layout. Free-mode underlines appear on the same frame.
- **No layout shift:**
  - Live stats, the top bar and the preset chips have fixed sizes, and update with transforms or opacity only.
  - Fonts are preloaded with `font-display: block` for the editor font, and `monaco.editor.remeasureFonts()` runs after they load, so nothing re-renders mid-snippet.
- **No React re-renders while typing:**
  - Per-keystroke state lives outside React render: engine state in refs or a transient Zustand store, and Monaco updated directly.
  - Live stats update at most about 10 times per second, through `requestAnimationFrame`.
- **Instant sound:** click and error sounds use the Web Audio API with pre-decoded buffers, so they overlap freely and start within about 10 ms. No `<audio>` elements.
- **Ready before you start:** Monaco, the fonts, the sounds and the next snippet in the session are preloaded and warmed up, so the first keystroke and the move to the next snippet are never slow. Moving to the next snippet takes under 150 ms, with a short cross-fade.
- **Focus mode transitions:** the UI fades out on the first keystroke and fades back in on pause or completion (about 150 ms, opacity only).
- **Performance budgets** (enforced by tests, §10):
  - Keystroke to painted frame: p95 under 16 ms and p99 under 25 ms on a 150-line snippet.
  - No long tasks over 50 ms while typing.
  - At most 1% dropped frames during a scripted typing run of 120+ WPM with the smooth caret and scrolling on.

### 6.3 Default shortcuts (all can be rebound)

| Action | Key |
|---|---|
| Command palette | `Ctrl+Shift+P` |
| Pause / menu | `Esc` |
| Restart snippet | `Alt+R` |
| Next snippet | `Alt+N` |
| Hint | `Ctrl+;` |
| Submit (free mode) | `Ctrl+Enter` |
| Open practice setup | `Alt+P` |
| Star / flag current | `Alt+S` / `Alt+F` |

`Tab` and `Enter` are never used as app shortcuts because they're needed for code. The global shortcuts must not conflict with Monaco's.

### 6.4 Command palette

Fuzzy search over: switching any preset, theme, font, mistake mode, fade level or quick pick; jumping to a snippet by name; toggling settings; and moving between pages. Inspired by Monkeytype's command line.

---

## 7. Pages

1. **Practice** (`/`): the typing screen, preset bar, setup drawer, results and session summary.
2. **Library** (`/library`): every snippet in a sortable, filterable table (shares the filter engine) with columns for title, kind, difficulty, mastery, attempts, best CPM, accuracy and last practised. It has a preview pane (code, metadata, prompt, notes), "Practise this" and "Practise selection", star/flag/hide controls, and opens the file in VS Code (`vscode://file/...` link).
3. **Stats** (`/stats`): totals (time, attempts, characters), accuracy and CPM over time, mastery by category, weakest snippets, most-missed characters and symbols (which also feeds the Phase 2 symbol drills), recent attempts list, and a practice-days calendar.
4. **Settings** (`/settings`): every setting, searchable, plus preset management, data export/import, and the content problems panel.

---

## 8. Data and persistence

- A **Vite plugin (`data-plugin`)** adds a local API under `/api/` (avoiding any URL words ad blockers match):
  - `GET/PUT /api/user`: settings, presets, stars, flags, hidden, last session. Written atomically (temporary file, then rename).
  - `POST /api/attempts` appends one JSON line to `data/history.jsonl`; `GET /api/attempts` returns them all, and the app computes aggregates in memory (fine up to tens of thousands of attempts).
  - `GET /api/health`.
- **Schema versioning:** each record carries `v`, and there are migration functions for future changes.
- **Backups:** a daily copy of `data/` into `data/backups/YYYY-MM-DD/`, keeping the last 14.
- **Fallback:** if the API is unreachable, attempts queue in IndexedDB and are flushed later, with a visible "unsynced" badge.
- `data/` stays a plain folder Claude can read later for weakness reports (Phase 3).

---

## 9. Start-up and running

- **`start.cmd` / `start.ps1`:**
  - Checks Node 24, pnpm and Python 3.11+ (installs what's missing via winget or corepack).
  - Runs `pnpm install` when the lockfile changes.
  - If port 4545 already answers `/api/health`, it **just opens the browser**; otherwise it starts the Vite dev server and opens `http://localhost:4545`.
- **`.claude/launch.json`:** updated to use the same script and port, so Claude Code's preview and your own start never conflict.
- Optional desktop shortcut created by the script (`MyMonkeyType.lnk`).
- **Dev and personal use share one server**: the Vite dev server with live reload, which gives instant content updates. A production build is a later item.

---

## 10. Testing and automation (Claude Code runs all of it)

| Layer | Tool | Covers |
|---|---|---|
| Unit + property | Vitest + fast-check | `evaluate()` (every edge case in §4.2), fade masks, metrics, mastery, weakness score, filter/sort engine, snippet parser, theme mapping, preset operations |
| Content | `tools/validate_snippets.py` | §3.4, all snippets |
| E2E | Playwright (Chromium headless) | page loads, no console errors, typing behaviour, presets saved, history written, filters, URL sync, command palette, results |
| **Full-content typing test** | Playwright + **keystroke planner** | For **every snippet × every built-in editor preset**, the planner produces the keys a person would press (no leading indent, Backspace to dedent, type over auto-closed characters, Enter between brackets). The run must finish with **100% accuracy and no stuck states**. Error-injection runs check strict reverts and free-mode highlighting. |
| Visual | Playwright screenshots | every page in both looks and three themes, for Claude Code to review |
| Performance and smoothness | Playwright timing + Chrome performance traces (CDP) | app logic per keystroke p95 under 8 ms; **keystroke to painted frame p95 under 16 ms and p99 under 25 ms**; no long tasks over 50 ms while typing; at most 1% dropped frames during a scripted 120+ WPM run with smooth caret and scrolling on; moving to the next snippet under 150 ms; first editor ready under 2 s (all on a 150-line snippet) |
| Real-browser acceptance | **Claude in Chrome** (the user's real Chrome, extensions on) | open the app, check the console, type a snippet in each mode, switch theme and preset, screenshot. Today's blank page would have been caught here. |

**Commands:** `pnpm test`, `pnpm validate`, `pnpm e2e`, `pnpm e2e:content`, `pnpm check` (types + lint + all of the above). Each milestone in §11 ends with `pnpm check` passing and a commit.

**Kept for future Claude Code sessions:**
- **`CLAUDE.md`:** repo map, commands, the content rules, the "no ad-blocker words in paths" rule, the definition of done (run `pnpm check`, take screenshots, check in real Chrome for UI changes).
- **Skills:**
  - `add-snippet`: given a problem or topic, writes the file with metadata, tests and prompt in our own words, then validates it.
  - `content-batch`: generates N snippets for a category with parallel subagents, then validates them all.
  - `validate-content`: runs the validator and fixes failures.

---

## 11. Phase 1 build milestones (each ends with tests passing and a commit)

| M | Scope | Done when |
|---|---|---|
| **M0** | **Reset and scaffold:** a new branch `trainer`, asset extraction script and run, removal of the Monkeytype app, scaffold of `app/`, start scripts, port and launch.json, `CLAUDE.md`, empty docs | the app starts at :4545 in Monkeytype's `serika_dark` colours; `pnpm check` runs; it opens in real Chrome **with the ad blocker on** |
| **M1** | **Content pipeline:** format spec doc, parser, `content-plugin` with live reload, validator, vocabulary, style guide, 5 sample snippets (one with prefill, one multi-item) | validator and parser tests pass; editing a file updates the index live |
| **M2** | **Engine:** ghost-layer spike (decision recorded in ARCHITECTURE.md), Monaco setup with VS Code Python rules, `evaluate()`, strict and free modes, completion, metrics, hints, fade 0–3 | unit and property tests pass; the keystroke planner runs over the samples × 3 presets with 100% accuracy; ghost alignment tests pass |
| **M3** | **Persistence and results:** data API, history, user state, backups, results screen with heatmap, mastery, auto fade | an attempt round-trips to `history.jsonl`; results match the recorded metrics |
| **M4** | **Practice:** filter, sort and session engine, setup drawer, quick picks, URL sync, the three preset kinds, file decks, command palette, shortcuts | E2E covers every filter group and preset operation |
| **M5** | **Appearance and feel (§6.2, §6.5):** 187 palettes, Monaco theme mapping, both looks, VS Code themes, fonts, carets, sounds, focus mode, live stats; smooth caret and scrolling, no layout shift, no re-renders while typing, preloading | screenshot review passes for both looks × three themes; the smoothness tests pass; a GIF of a smooth typing run is recorded and reviewed (`e2e/screenshots/smooth-typing.gif`: no caret jumps, scroll jumps or flicker) |
| **M6** | **Library and stats pages** | E2E and screenshots |
| **M7** | **Content:** about 100 units per §3.6 via the `content-batch` skill and parallel subagents, all validated | `pnpm validate` passes; the full-content typing test passes over all units × 3 presets |
| **M8** | **Final acceptance:** full `pnpm check`, performance budget, Claude in Chrome real-browser pass (with a GIF of the strict-mode run in the Monkeytype look), README (how to run and add content), final commit | everything green, with a short report and screenshots |

Risk is front-loaded: **M2 (the engine) is where the project succeeds or fails**, so it comes before any UI polish.

---

## 12. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Ghost text drifts out of line with the typed characters | Spike two approaches in M2 with pixel-alignment tests before building on either |
| Auto-close and auto-indent create false errors | `evaluate()` as a pure, heavily property-tested function; the keystroke planner tests every snippet in every preset |
| Monaco behaves differently from VS Code | Import VS Code's own Python language-configuration rules; edge-case tests in §4.2 |
| Ad blockers or extensions break loading | No blocked words in paths; acceptance check in real Chrome with extensions |
| Windows path bugs (like the `@fsC:` 404 seen today) | Use POSIX paths in URLs; tests run on Windows itself |
| Wrong or inconsistent snippets | Tests in every file, validator gate, style guide, ruff formatting |
| Content generation is slow | Parallel subagents by category, batch validation, Phase 1 capped at about 100 units |
| Losing history | Append-only JSONL, atomic writes, daily backups, IndexedDB fallback |
| Scope creep | Milestones with gates; everything else goes in the §13 backlog |

---

## 13. Roadmap after Phase 1 (kept in mind, not built yet)

**Phase 2: depth of practice**
- Spaced repetition (FSRS-lite) with "due" sorting, a daily queue and review forecasts
- **Rapid idiom sprints** (Monkeytype word-mode feel, one-liners back to back) and **fill-in-the-blank** mode (blank out tokens such as `heapq.____`)
- **Symbol drills built from your own errors** (most-missed characters and pairs)
- **Chunk practice:** your worst lines or a chosen range, from results or the library
- **Session recipes:** multi-step sessions (idioms → due problems at fade 2 → symbol drill)
- More fade variants: hide identifiers only, hide one function at a time
- **Content expansion:** finish NeetCode 150, then Blind 75 / Grind 75 extras, the remaining DS/algorithms (Tarjan/SCC, bridges, A*, Manacher, Z-algorithm, sparse table, LCA/binary lifting, matrix exponentiation, bitmask DP, digit DP, interval DP), more Python stdlib idioms and gotchas, all generated in automated validated batches

**Phase 3: beyond typing**
- **Free recall graded by running your code in the browser (Pyodide)**, so equivalent code with different names still passes
- Interview simulator: prompt only, a countdown, no ghost, then tests run and a review
- Import your own LeetCode submissions through the browser as personal snippets
- Claude-written **weakness reports and practice plans** from `data/history.jsonl` (scheduled weekly)
- Other languages (SQL, Java, C++, TypeScript), plus a production build and desktop-app packaging

---

## 14. Resolved before the build prompt (2026-11-26)

1. **Git remote:** Claude Code creates a **private GitHub repo** for the fork via `gh` and pushes to it. The old `origin` is kept as `upstream-archive` for reference only.
2. **`data/` (history) is committed** to that private repo as a backup.
3. **Stack and port:** React and port 4545, as proposed.
4. **Monkeytype's normal word test is dropped entirely.**
5. **Phase 1 problem list:** the 20 hard NeetCode problems in §3.6, as proposed.
