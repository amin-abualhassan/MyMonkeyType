# MyMonkeyType: Phase 2 specification (depth of practice + content)

*Approved 2026-11-27. It builds on Phase 1 (`docs/PLAN.md`); everything in Phase 1 stays valid unless this document says otherwise. Section numbers here are prefixed with **P2-** to avoid clashing with PLAN.md.*

---

## P2-0. Goals and principles

Phase 1 trains typing and recall of whole snippets. Phase 2 adds:
- **When** to practise: spaced repetition.
- **Finer-grained** practice: fill-in-the-blank, chunks of your worst lines, drills on the symbols you miss.
- **Faster formats:** sprints.
- **Composed sessions:** recipes.
- **The full content library.**

Principles:
1. **Additive and non-breaking.** All Phase 1 behaviour, defaults, data and tests stay as they are. The user hasn't used the app much yet, so nothing that exists today changes how it behaves by default, except the home page gaining a "Today" panel (P2-5.4).
2. **One engine.** Every new mode runs on the same evaluate/editor engine, generalised where needed (P2-1), never forked.
3. **History is the source of truth.** Spaced-repetition state, weak symbols and chunk statistics are *derived* from `data/history.jsonl` by pure functions, so they're reproducible, testable and never out of sync. Only explicit user actions (reset card, bury, suspend) are stored as small event records in `user.json`.
4. **Backward-compatible data.** New attempt fields are optional, the existing `v` schema versioning and migrations are respected, and `data/` is backed up before the first migration runs.
5. **Every new mode is selectable everywhere:** the practice setup drawer, quick picks, the command palette, presets and recipes.

---

## P2-1. Engine generalisation (foundation for P2-2 and P2-3)

### P2-1.1 Locked ranges

Generalise Phase 1's single read-only **prefill** into a list of **locked ranges**: read-only stretches of the target that are pre-inserted into the document, with **editable gaps** between them.
- Prefill becomes the special case "one locked range at the start".
- `evaluate()` checks each gap against its own target substring, with the same rules as Phase 1 §4.2 (pending indentation, pending auto-closes, trailing-whitespace normalisation) applied *within* the gap.
- Edits that touch a locked range are rejected (in both mistake modes) and are not counted as errors.
- **Navigation:** when a gap is complete, the caret jumps to the start of the next gap. `Tab` at the very end of a completed gap also jumps.
  - Tab still inserts indentation when it's legitimately needed inside a gap. To tell the two apart: the jump only happens when the gap is complete and the caret is at its end.
  - `Shift+Tab` goes back to the previous gap (completed gaps stay editable in free mode and locked in strict mode).
- Auto-indent inside a gap uses the real surrounding document (Monaco does this naturally, because the locked text is really in the document).
- The ghost layer shows the target only inside gaps; locked text is rendered normally (full colour, not ghost).
- Completion means every gap is complete.
- **Tests:**
  - Every Phase 1 engine test still passes unchanged, with prefill now running through locked ranges.
  - New unit and property tests: random snippets × random gap layouts × the 3 editor presets.
  - The keystroke planner learns about gaps (jump with Tab, or automatically on completion). `e2e:content` gains a gap-mode run per snippet (P2-8).

### P2-1.2 Token classification

Add a pure helper, `classifyTokens(target) → Token[]`, giving each token's span, Monaco token type (from `monaco.editor.tokenize` for `python`, so it matches the syntax colours) and a semantic class:

```
keyword | builtin-call | stdlib-call | method-call | identifier | parameter
| number | string | operator | comparison | bracket | punctuation | comment
| lambda-body | key-argument | condition | return-expr
```

The higher-level classes (`condition`, `return-expr`, `key-argument`, `lambda-body`) come from a small structural pass over lines and brackets. A full parser isn't needed.

It is used by cloze (P2-3), the new fade styles (P2-1.3) and symbol drills (P2-4.2). Add a stdlib API vocabulary (`heapq.*`, `bisect.*`, `collections.*`, `itertools.*`, `functools.*`, common `str`/`list`/`dict`/`set`/`deque` methods, `math.*`) in `content/_vocab.yaml` or a sibling file, so `stdlib-call` and `method-call` are reliable.

### P2-1.3 Fade styles

Phase 1's fade levels 0–3 are now the **"lines"** fade style. Add three more, chosen with a **fade style** setting next to the level:

| Style | What is hidden |
|---|---|
| **lines** (existing) | levels 0–3 as in Phase 1 |
| **identifiers** | names (variables, parameters, function and method names, attributes) are hidden; keywords, operators, brackets, literals and structure stay visible |
| **first letters** | only the first character of each identifier, keyword and literal is shown; punctuation and operators are shown |
| **blocks** | one logical block (a function, or a top-level `for`/`while`/`if` body) is hidden per attempt, rotating through the blocks across attempts (the rotation is stored per snippet, derived from history) |

**Mastery and auto-fade still use the lines ladder only.** The other styles are practice styles, recorded on each attempt (`fadeStyle`), and they count towards spaced repetition (P2-5) as recall attempts when they hide at least 30% of the typed characters.

---

## P2-2. Chunk practice

Practise just part of a snippet: typically your worst lines.

- **Entry points:**
  - On the results screen: **"Practise worst lines"** and **"Select lines…"**.
  - In the library preview: select lines by dragging, then **"Practise selection"**.
  - In the command palette: "Practise worst lines of …".
- **Worst-lines algorithm** (pure, tested):
  - Score each line from history: errors, hesitations, hints and time-per-character relative to your median, weighting recent attempts more heavily.
  - Pick the contiguous window of 3–12 lines with the highest total score.
  - Expand it outward to whole block boundaries (never start a chunk halfway into an indented block's header).
  - If there's no history, use the latest attempt's heatmap.
- **A chunk attempt:**
  - Everything outside the chunk is locked (P2-1.1), so the indentation context is real.
  - You type only the chunk. Fade applies inside the chunk.
  - The editor scrolls to the chunk, and the lines above it are visible as context.
- **Options:** "repeat until N clean in a row" (default 3; *clean* means accuracy of 98% or more with no hints), plus fade.
- **Recording:** attempts are saved with `chunk: {startLine, endLine}`. They show in the history and stats for that snippet, but **do not** count towards whole-snippet mastery and are not spaced-repetition reviews. A "chunks" filter dimension is added: "has struggling lines" (any line whose score is above a threshold).

---

## P2-3. Fill-in-the-blank (cloze) mode

The whole snippet is shown with **blanks**, and you type only the blanks. It's built on locked ranges (P2-1.1): blanks are the gaps, and everything else is locked.

### Blank generation

**Strategies**, mixable, each with its own toggle:

| Strategy | What gets blanked |
|---|---|
| `api` | stdlib and method calls (`heappush`, `bisect_left`, `popleft`, `most_common`, …) |
| `args` | call arguments, especially `key=` and lambda bodies |
| `conditions` | `if`/`while`/`elif` conditions |
| `returns` | return expressions |
| `operators` | comparisons and arithmetic operators in expressions |
| `lines` | whole random lines |
| `authored` | blanks marked in the content file |

**Authored blanks.** The files stay valid Python:
- A trailing comment `# @blank` on a line blanks the whole line (without the marker comment).
- A header field `blanks: ["key=lambda x: (-x[1], x[0])", "heapq.heappush"]` lists substrings to blank (every occurrence inside the typed region).
- The parser and the Python validator must both support and validate these (the validator checks that each listed substring occurs).
- The marker comment is stripped from the typed target in every mode.

**Density** (low ~10%, medium ~20%, high ~35% of the typed characters) and a seeded random generator, so a given attempt can be reproduced. Blanks never split a token, never fall inside a locked prefill, and never touch each other: neighbouring blanks are merged.

### Interaction and scoring

- **Display:** blanks show as underscored placeholders sized to the answer length (toggle "show length", on by default).
- **Hints:** the hint key reveals the next token of the current blank.
- **Mistake modes:** strict and free both apply.
- **Recorded per attempt:** blanks total, blanks correct on the first try, per-blank errors and hints, and the strategy mix.
- **Results:** shows each blank with your first attempt versus the answer.
- **Spaced repetition:** a cloze attempt counts as a recall attempt when density is medium or higher.

---

## P2-4. Sprints and symbol drills

### P2-4.1 Sprint mode

Short items back to back in one continuous stream, like Monkeytype's word mode.

- **Sources:** any filter set or practice preset. The default source is `kind: idiom | gotcha` with at most 6 typed lines.
- **Length:** timed (15 / 30 / 60 / 120 s) or by count (10 / 25 / 50 items).
- **Flow:**
  - Each item is typed in the same editor area and **advances automatically on completion**, with no results screen in between; the next item slides in within 100 ms.
  - The title of the next item is previewed in a small strip. The current item's title is shown, and so is its prompt when fade is used.
  - Fade style and level apply per item (default fade 0). Mistake modes apply.
- **End screen:** items completed, CPM, accuracy, list of items with their misses, comparison with your previous sprints of the same source.
- **Recording:** each item is a normal attempt with `mode: "sprint"` and a `sprintId`. The whole sprint is also summarised as a record with `kind: "sprint"`. Sprint items count towards mastery and spaced repetition the same as normal attempts at the same fade.

### P2-4.2 Weak-symbol analysis and symbol drills

**Analysis** (pure, derived from history):
- For each **expected character** in code, the error rate is errors ÷ occurrences typed.
- For each **bigram** (previous character plus expected character), the same.
- Rates use smoothing: a Bayesian average towards your overall error rate, so rare characters don't dominate.
- Recent history is weighted more heavily (exponential decay, half-life 14 days by default).
- The output is a ranked list of weak characters and bigrams, with occurrences, error rate, trend and the snippets they occur in.

**Stats page, new "Weak symbols" panel:** a top-20 table with a trend sparkline for each, and a keyboard-style heat view of your most-missed characters.

**Symbol drill** (a new mode, using the sprint stream engine):
- Items are made of:
  - (a) **real fragments:** short spans (one line, or a sub-expression of at least 8 characters) taken from content and containing your top-K weak characters or bigrams, chosen to cover all K;
  - (b) **synthetic code-shaped items** from a template bank (`dp[i - 1][j]`, `grid[r][c]`, `!= -1`, `-> int:`, `**kwargs`, `__init__`, `[::-1]`, `{k: v for k, v in d.items()}`, `lambda x: (-x[1], x[0])`, …), filtered to those containing weak symbols.
- **Settings:** the mix of real and synthetic (default 70/30), K (default 8), duration or count.
- If there isn't enough history yet (under 500 typed characters), a built-in general symbol set is used, with a note saying so.
- Drill attempts are recorded with `mode: "symbol-drill"` and never count towards snippet mastery or spaced repetition.

---

## P2-5. Spaced repetition (FSRS)

### P2-5.1 Model

- Use the **FSRS algorithm via the `ts-fsrs` package** (MIT); don't write it by hand. Pin the version and record it in DECISIONS.md.
- **One card per practice unit** (snippet id or item id).
- **Card state is derived** by replaying history (P2-0 principle 3): `deriveCards(history, userEvents, settings, now) → Map<id, Card>`. It's a pure function, memoised, and recalculated when history or settings change.

**Card lifecycle**
- **New:** never practised.
- **Learning:** practised, but not yet at mastery fade level 2 on the lines ladder. These items are driven by Phase 1's mastery and auto-fade; their attempts are not FSRS reviews.
- **Review:** once mastered at lines level 2, the card enters FSRS with its first review dated at the mastery moment. From then on, any **recall attempt** is an FSRS review. A recall attempt is:
  - lines fade 2 or higher;
  - another fade style hiding at least 30% of the characters;
  - cloze at medium density or higher;
  - a full-snippet attempt only (chunks and symbol drills never count).
- Review attempts use **auto-fade**, which for cards in review means lines level 3 by default (setting: "review fade": level 2 / level 3 / random recall style).

**Automatic rating from the attempt** (all thresholds configurable; defaults below):

| Rating | Rule (first match wins) |
|---|---|
| Again | submitted incomplete, or accuracy < 85%, or 3 or more hints |
| Hard | accuracy < 95%, or 1–2 hints, or hesitations per 100 characters above your 75th percentile |
| Easy | accuracy ≥ 98%, no hints, hesitations below your 25th percentile, and CPM at or above your median for that kind |
| Good | everything else |

**Several attempts on the same card in one day:** only the first counts as the FSRS review; later ones are practice. This matches standard SRS behaviour.

**Settings:** desired retention (default 0.90), maximum interval (default 180 days), new cards per day (default 8), reviews per day (default 60), learn-ahead window (default 20 min), review fade, the rating thresholds above, and the "first review of the day only" rule.

### P2-5.2 User actions (stored as events in `user.json`)

Reset a card (back to new), **bury** until tomorrow, **suspend** (excluded from spaced repetition, separate from Phase 1's hidden flag), unsuspend, and "forget mastery" (also resets the lines ladder). Each event has an id, a timestamp and a type, and can be undone from the card's detail view.

### P2-5.3 Selection and stats integration

- **New filters:**
  - SR state (new / learning / review / suspended / buried);
  - due (now / today / in the next N days / overdue by more than N days);
  - retrievability (range);
  - stability (range);
  - lapses (range).
- **New sorts:** "due first, then by retrievability", and "lowest retrievability".
- These are available in the setup drawer, the library, presets, recipes and the command palette.
- **Stats additions:** a 30-day review forecast (bar chart), true retention (share of reviews not rated Again, over 7 / 30 / all days), counts by card state, cards with the most lapses, and a practice streak.
- **Library additions:** state, due date and retrievability columns; a card detail drawer with the review log and the event actions.

### P2-5.4 "Today" on the home page

A compact panel above the typing area (collapsible, and its state is remembered):
- due reviews, learning items with an auto-fade step available, new cards left today, and the estimated time;
- a single **Start today** button that runs the **Daily** recipe (P2-6).

When everything is done: "All caught up". It shows the next due time and offers optional extras (a sprint, a symbol drill, worst lines).

The new-card source is a setting: curriculum order (default), weakest topics first, or a chosen practice preset.

---

## P2-6. Session recipes

A **recipe** is a multi-step session.

**Step fields:**

| Field | Values |
|---|---|
| mode | `normal \| sprint \| cloze \| symbol-drill \| chunk-worst \| due-reviews \| new-cards` |
| source | a practice preset id, inline filters, or "auto" (for `due-reviews` / `new-cards`) |
| size | count, or time |
| fade | style and level |
| options | mistake mode, editor preset, cloze settings, … |
| skip if empty | yes / no |

**Built-in recipes** (read-only, can be duplicated):
1. **Daily:**
   - 60 s idiom sprint;
   - due reviews (up to the daily limit);
   - new cards (up to the daily limit);
   - 60 s symbol drill;
   - worst lines of the weakest reviewed card today (skip if empty).
2. **Warm-up (10 min):** 30 s sprint, 3 cloze items at medium density, 1 due review.
3. **Deep dive:** one chosen problem taken up the ladder: fade 0, 1, 2, 3, then worst lines until clean.
4. **Interview mode:** 1 hard problem at lines level 3, with the prompt shown, strict mode, the LeetCode editor preset, and a 25-minute cap.

**UI**
- A recipe editor (list of steps; add, reorder by drag or keyboard, remove, duplicate; each step edited with the same controls as the setup drawer) and a preview of the estimated total time.
- Recipes are a **fourth preset kind**, with all of Phase 1's preset operations.
- File-based recipes live in `content/decks/` with `type: recipe`, validated by the existing deck schema (extended).

**Running a recipe:**
- A brief interstitial between steps shows the next step and its size. `Enter` continues; `Alt+N` skips the step.
- Progress across steps is shown in the top bar.
- At the end, a summary for the whole recipe.
- Recipe runs are resumable like sessions (Phase 1's "continue" behaviour), including the remaining time for timed steps.

---

## P2-7. Content expansion

**Targets** (after Phase 2, counting existing units):

| Area | Target |
|---|---|
| **NeetCode 150** | **all 150** problems |
| **Blind 75 / Grind 75** | every problem on either list that isn't already covered |
| **Advanced algorithms** | Tarjan's SCC, Kosaraju, bridges and articulation points, A*, 0-1 BFS, Manacher, Z-algorithm, sparse table, LCA via binary lifting, matrix exponentiation, Hierholzer (Eulerian path), topological sort with cycle report, Fenwick tree with range update |
| **DP families** | bitmask DP (TSP-style), digit DP, interval DP, tree DP, DP on subsequences, state-machine DP (stock problems) |
| **Python idioms** | +20 units (e.g. `str.translate`/`maketrans`, `itertools.islice`/`zip_longest`/`starmap`, `functools.total_ordering`, `dataclass(order=True)`, `heapq.merge`, `sorted` stability tricks, `collections.OrderedDict.move_to_end`, `array` of bits via `int`, `sys.stdin` fast input, `math.lcm`/`prod`, `any`/`all` generators, `enumerate` reverse, `itertools.combinations_with_replacement`) |
| **Gotchas** | +8 units |

**Problem lists:**
- Fetch the official lists (NeetCode 150, Blind 75, Grind 75) **as problem names and slugs only**, and store them in `content/_lists/{neetcode-150,blind-75,grind-75}.yaml` with the source URL and the retrieval date.
- Set the `sources` field of every existing problem snippet from these lists.
- Add a "list coverage" view to the Library (a filter is enough: source × practised / unpractised) and a coverage percentage per list in Stats.

**Correctness (stricter than Phase 1):**
- Every problem has at least 3 hand-written assertions covering edge cases.
- **Wherever a brute-force solution is easy to write, add a randomised cross-check** (a seeded RNG, at least 200 cases, with a brute-force reference defined in the tests section) comparing the canonical solution against it.
- The validator reports which files have cross-checks, and the build log records the coverage.
- Prompts are in our own words; no LeetCode or NeetCode text or code is copied.
- Every problem has a prefill.
- At least 30% of the new problems have **authored blanks** (`blanks:` or `# @blank`) on their key lines, so cloze has handpicked targets.

**Process:** the `content-batch` skill with parallel subagents, one per topic, in batches of about 15–25 units. Each batch must pass `pnpm validate` before the next starts. All the Phase 1 content rules (style guide, vocabulary, unique ids) apply.

---

## P2-8. Testing additions

Phase 1's test layers and `pnpm check` gates stay. Additions:

- **Unit + property tests:**
  - locked ranges (random gaps × presets), token classification, every fade style mask;
  - cloze blank generation (determinism by seed, never splitting tokens, density within ±5%, authored blanks honoured);
  - the worst-lines window algorithm;
  - weak-symbol analysis on fixtures;
  - FSRS derivation (replaying a fixed history gives a fixed result; rating rules at every threshold boundary; first-review-of-the-day rule; bury, suspend and reset events);
  - recipe step resolution and skip-if-empty.
- **E2E:** every new mode end to end (normal → results → chunk; cloze with Tab navigation in both mistake modes; a timed sprint and a counted sprint; a symbol drill with fixture history; Today panel → Daily recipe → summary; the recipe editor and all preset operations for recipes; the new filters and sorts; the card actions in the library).
- **`e2e:content` additions** (all practice units):
  - one cloze run per unit at medium density, mixed strategies, fixed seed, alternating strict and free;
  - one chunk run per unit of 6+ lines (middle window);
  - for 25% of units chosen by a fixed seed, one run for each new fade style.
  - The planner handles gaps.
  - A wall-time budget is reported; if the suite exceeds 40 minutes, split it into `e2e:content` (core) and `e2e:content:extended`, and run both in M-final.
- **Screenshots** (`e2e:screens`): add the Today panel, cloze, sprint, symbol drill, the recipe editor and interstitial, the card detail view and the weak-symbols panel, in both looks × three themes.
- **Smoothness:** the Phase 1 §6.5 budgets must also hold in the sprint stream and in cloze gap jumps (moving to the next item or gap in under 100 ms, keystroke to painted frame p95 under 16 ms).
- **Data safety:**
  - Before the first run of the new code, `data/` is backed up to `data/backups/pre-phase2-<timestamp>/`.
  - E2E and acceptance runs use an isolated data directory (an environment variable or flag), so they never touch the user's real `data/`. If Phase 1 already does this, verify it; if not, add it and use it everywhere.
