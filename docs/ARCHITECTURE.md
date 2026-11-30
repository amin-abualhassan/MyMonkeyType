# Architecture

How the trainer is put together. The spec is `docs/PLAN.md`; choices and their reasons are in `docs/DECISIONS.md`.

## Runtime

- One Vite dev server (`pnpm dev`, port 4545, `strictPort`) serves the React app from `app/` plus two Vite plugins: `app/plugins/data-plugin.ts` (local API under `/api/`) and `app/plugins/content-plugin.ts` (the live snippet index). No other servers, no network at runtime.
- Env vars read by `app/vite.config.ts`: `MMT_PORT` (default 4545), `MMT_DATA_DIR` (default `data/`), `MMT_CONTENT_DIR` (default `content/`), `MMT_OPEN=1` (open the browser on start; set by `start.ps1`).
- The e2e suite runs its own server on 4546 against scratch copies (`e2e/prepare.mjs` → `e2e/.tmp/content`, `e2e/.tmp/data`).

## Layers

| Folder | Role | Rules |
|---|---|---|
| `app/src/engine/` | pure typing logic: `evaluate()`, fade masks, hints, ghost mask, metrics | no React, no Monaco (ESLint-enforced) |
| `app/src/editor/` | Monaco integration: setup, Python rules, options, the typing session, the ghost layer | the only code that imports Monaco |
| `app/src/content/` | snippet types, parser, indexer, client store | parser mirrored by `tools/validate_snippets.py` |
| `app/src/practice/` | sessions, results, mastery; Phase 2: worst lines, streams, weak symbols, cards (FSRS), recipes | pure |
| `app/src/presets/` | editor / appearance / practice presets | (M4) |
| `app/src/theme/` | palettes → CSS variables, palette → Monaco theme, local fonts | |
| `app/src/ui/` | pages, layout, routes | routes in `ui/routes.ts` |
| `app/src/data/` | API client, `api-paths.ts` | |
| `app/src/dev/` | dev-only: `window.__mmt` handle, `/harness.html` editor harness | absent from builds |
| `app/plugins/` | Vite plugins (node side) | |

## Content

`content/**/*.py` → `parser.ts` (header, regions, items, derived fields) → `indexer.ts` (whole repo, cross-file checks) → `virtual:snippets` → `content/store.ts` (Zustand). Changes under `content/` rebuild the index and reach open pages through the HMR event `mmt:content` (no reload). Broken files go to the content-problems panel. `tools/validate_snippets.py` implements the same parsing rules plus compile/tests/style/prompt checks; `tests/content-crosscheck.test.ts` requires both parsers to agree on every file.

## The typing engine (`app/src/engine/`)

- `evaluate(doc, cursor, target, profile)` implements §4.2 as a pure function: completed lines must match; the cursor line before the cursor must be a prefix of its target line (whitespace-only = pending indentation; `else:`-style lines may sit one level deep while the editor dedents them); after the cursor only auto-inserted closers (matching later target characters in order) or correct text may follow. Complete = normalised text equal to the target with no pending closer left to type over.
- `errorRanges()` gives the wrong stretches for free-mode underlining.
- `fade.ts` (levels 0–3, seeded level-1 sampling), `hints.ts` (next token / rest of line), `ghost.ts` (per-line mask: typed columns, faded, shape, revealed), `metrics.ts` (active time with idle cap and blur pause, CPM/WPM, accuracy, errors, hesitations, hints, time per line).
- Tested by 70+ unit tests (every §4.2 case) and fast-check properties over generated Python and every content file: every correct prefix (with or without editor-inserted closers) is on track, every single wrong character is off track, typing the whole target completes exactly once.

## The editor (`app/src/editor/`)

- `monaco-setup.ts` is the only Monaco import: `editor.api` plus three contributions (word operations for Ctrl+Backspace/Delete, bracket matching, suggest). Find, hover, F1 palette, context menu, multi-cursor, folding, code lens and parameter hints are not loaded at all. The editor worker is bundled through Vite's `?worker`.
- Python behaviour = VS Code's built-in language configuration + the VS Code Python extension's onEnter rules (`vscode-python-rules.ts`, MIT, SHAs recorded) + two additions VS Code users get from Pylance: outdent after `return`/`raise <value>` and dedent of `else:`/`elif`/`except`/`finally` when its `:` is typed (`installDedentOnType`, synchronous). Every rule is switched by the §6.1 toggles (`behavior.ts`, `python-language.ts`) and tested against real Monaco in `/harness.html` (`e2e/monaco-rules.spec.ts`).
- Monaco quirks handled: models forced to LF (CRLF default on Windows); `forceTokenization` after every change, because Monaco skips onEnter rules and auto-closing on lines its background tokenizer hasn't reached; auto-indent level "advanced" (at "full", indentation rules override the outdent onEnter rules).
- `session.ts` (`TypingSession`) is one attempt: it owns the editor you type in, the ghost layer, metrics and hints. After each change (in a microtask, once Monaco has moved the cursor) it evaluates the typed region. Strict mode reverts an off-track edit with the inverse edit via `executeEdits` (no undo stop, so it nets out inside the typing's undo group). Free mode keeps it and underlines `errorRanges`. Content keystrokes that leave the doc off track are counted as errors (strict: each rejected key). The prefill is read-only (edits touching it are reverted silently). Paste and drop are blocked and counted; F1 is swallowed; Ctrl+; hints; Ctrl+Enter submits in free mode.

### Ghost layer (decided by the M2 spike)

**Chosen: option 1, the underlay editor** (`ghost-underlay.ts`). A second, read-only Monaco instance holds prefill + target, sits behind the transparent editor you type in, shares every layout option (`layoutOptions()`), and follows its scroll position. Decorations make typed columns transparent, faded lines invisible or bars, and hint reveals highlighted. Auto-inserted closers waiting after the cursor are made invisible in the overlay, so the ghost shows where they belong.

Evidence (`e2e/ghost-alignment.spec.ts`, real glyph boxes via DOM Ranges, after setting N correct characters on a 147-line snippet with a 358-character line):

| | JetBrains Mono 14/20 | Fira Code 14/20 (+ ligatures 20) | Source Code Pro 14/20 |
|---|---|---|---|
| Option 1, line 40 | 245/209 typed glyphs, 0 off by >1px | same counts, 0 | same, 0 |
| Option 1, scrolled to line 140 | 226/199, 0 | 0 | 0 |
| Option 1, end of the long line (scrolled right) | 415, 0 | 0 | 0 |
| Option 2, line 40 | **failed**: no typed glyph on screen | failed | failed |

Option 2 (injected text on the cursor line + a view zone with the remaining lines) failed because inserting/moving a view zone under the typed lines shifts the layout after Monaco has already scrolled to the cursor, so the typed text scrolls out of view. Its prototype was deleted. Option 1 needed two fixes found by the same test: no padding view zone in the overlay (use `scrollBeyondLastLine` on both editors instead), and re-sync the ghost's horizontal scroll when its content width grows (Monaco measures line widths lazily and clamps `scrollLeft`).

### Performance

`e2e/latency.spec.ts` types the 147-line fixture through the planner and reads the session's own timings (evaluate + ghost + decorations per change): 4,855 changes, p50 0.10 ms, p95 0.20 ms, max 1.8 ms (budget: p95 < 8 ms). Editor ready 215 ms after navigation (budget 2 s).

## Practice: setup, sessions, presets

- **Setup** (`content/filters.ts`): filters (content + history), 10 sorts and session settings as plain data; `selectSnippets` filters, sorts (ties by curriculum order, random sorts seeded) and cuts to the session size. History filters read per-snippet stats (`practice/stats.ts`) and user marks through a `FilterEnv`.
- **URL** (`content/setup-url.ts`): the setup lives in the practice URL with readable keys (defaults left out), so every setup is a bookmark. The setup drawer (`ui/practice/SetupDrawer.tsx`) edits the URL; the live preview and the preset bar read it back. Decks (`content/decks/*.yaml`, `content/decks.ts`) use the same keys.
- **Sessions** (`practice/session-runner.ts`): a pure state machine (queue, repeat N, repeat until accuracy with a cap of 10, timed sessions, skip, restart, pause). `ui/practice/run-actions.ts` drives it from the UI and keeps the last session in `user.json` once a run has moved (so a page load never replaces the session you want to continue). The last session is saved paused, so a timed session's clock stops while you are away. Other pages start a session through `requestStart(query)` (a `startRequest` in the UI store that the practice page acts on); a bare `/` carries on with the current run, else an unfinished last session, else the last setup.
- **Presets** (`presets/presets.ts`): three kinds (editor behaviour, appearance, practice) with built-ins, quick picks and file decks; save as / rename / overwrite / duplicate / delete / set default / export / import as pure functions over the preset store in `user.json`. Settings (`ui/settings/`) is the full manager; the drawer has quick access.
- **Commands** (`ui/shortcuts.ts`, `GlobalShortcuts.tsx`, `CommandPalette.tsx`): rebindable app shortcuts with conflict checks (never a key the editor needs, never a bare printable key, never a duplicate); Ctrl+Shift+P opens a fuzzy palette over pages, practice actions, presets, mode, fade, toggles and snippets.

## Library, stats, data transfer

- **Library** (`ui/pages/LibraryPage.tsx`): the practice filter engine and URL codec over a sortable table, with a preview pane; code is highlighted statically with the look's Monaco rules (`editor/theme.ts` `tokenizePython` + `theme/monaco-theme.ts` `tokenStyle`).
- **Stats** (`ui/pages/StatsPage.tsx`): pure aggregates in `practice/overview.ts`, drawn by the themed SVG components in `ui/stats/charts.tsx` (each with a table view).
- **Export/import** (`data/transfer.ts`, Settings "data"): a JSON bundle of user.json + history; `POST /api/import` merges or replaces (after a backup to `data/backups/import-<time>/`).

## Theming and appearance

- **Themes:** `palettes.json` holds the 187 Monkeytype palettes; `theme/vscode-themes.ts` adds Dark+, Light+, Monokai and High Contrast as palettes with their own token colours (`ALL_THEMES` = both). `applyPalette()` writes a theme as CSS variables (`--bg`, `--main`, `--sub-alt`, …) on `<html>`; Tailwind v4 maps them to utilities (`bg-bg`, `text-main`, …) via `@theme inline` in `app/src/index.css`. `theme/monaco-theme.ts` maps a theme to a Monaco theme (syntax colours from the palette, VS Code tokens, or off) with transparent editor backgrounds (the page colour shows through; the ghost sits underneath). `index.html` paints serika_dark before the CSS bundle loads.
- **The look in use** (`theme/appearance-rules.ts`, `ui/appearance.ts`): `settings.appearance` in user.json, else the default appearance preset; on the practice page a session's `look=` preset, and a theme preview (picker hover, palette selection) on top. `ui/AppearanceRoot.tsx` applies it: palette variables, `color-scheme`, `data-layout` (monkeytype / vscode), ghost opacity, the Monaco theme and the sound settings. The practice page turns it into editor options (font, size, line height, ligatures, line numbers, minimap, caret, smooth caret).
- **Sounds** (`theme/sounds.ts`): Monkeytype's click and error sets through Web Audio; the typing session calls `onKey` / `onError`.
- **Focus mode:** the first key of an attempt sets `typing` in the UI store; the header and preset bar fade out until the mouse moves.
- **Feel (§6.5):** per-keystroke work never touches React: the typing session updates Monaco and the ghost directly, live stats (`ui/practice/LiveStats.tsx`) and the run progress write their own text at most 10 times a second. The caret glides with Monaco's smooth-caret transition at Monkeytype's speeds and blinks only after 1 s idle; in the Monkeytype look the session glides the view to keep the typing line a third of the way down (`followCaret`), and the ghost copies every scroll step. Budgets are enforced by `e2e/smoothness.spec.ts`; `pnpm e2e:gif` records `e2e/screenshots/smooth-typing.gif` for review, and `pnpm e2e:screens` screenshots every page in both looks × three themes.

## Testing tools

- `e2e/planner.ts`: the keystroke planner, independent of the engine. It models the editor (auto-indent, outdent, Enter between brackets, auto-close with `autoCloseBefore`, quotes and string prefixes, overtype) and emits the keys a person would press: Backspace to dedent, Tab to indent, ArrowDown+End onto a closer line the editor made.
- `e2e/typing.ts`: opens a snippet, types a plan line by line with real key presses and checks progress and errors after each line (fails at the exact line, with a diff).
- `tools/blocked-words.ts`: ad-blocker word matcher, used by `tests/path-guard.test.ts` (file paths, routes, API paths) and `e2e/smoke.spec.ts` (every request, including the Monaco worker's).

## Phase 2 (`docs/PLAN_PHASE2.md`)

- **Locked ranges** (`engine/locked.ts`): an attempt is a *layout*: the document text plus the gaps you type, each with its target. Whole snippets, chunks (worst lines), cloze blanks and drills are all layouts, so one engine evaluates them (§4.2 per gap, with the locked text around it). The session (`editor/session.ts`) maps gap ranges through every Monaco change, clamps the caret into gaps, jumps on when a gap completes and binds Tab / Shift+Tab; locked text is drawn by the overlay and kept in place with injected-text padding and view zones; the ghost shows only gap targets.
- **Tokens and fade styles** (`engine/tokens.ts`, `engine/fade-styles.ts`): a small Python lexer plus structural spans (`content/_api.yaml` names library calls) classify every target character; the fade styles hide lines, identifiers, all but first letters, or whole blocks, and `hiddenShare` says how much was hidden.
- **Cloze** (`engine/cloze.ts`): candidates per strategy, plus author-marked blanks (`blanks:` header and `# @blank`), picked to a density (±5%) with a seeded multi-trial search; balanced brackets only, no touching blanks.
- **Worst lines** (`practice/worst-lines.ts`): per-line scores from errors, hesitations and hints over recent attempts; the worst 3–12-line window, widened to whole blocks. A chunk session repeats until N clean attempts in a row (`practice/session-runner.ts`).
- **Streams** (`ui/practice/StreamView.tsx`, `StreamHost.tsx`): a sprint or symbol drill is one run step holding many short items; per-item state lives outside React, items switch in about 12 ms. `practice/weak-symbols.ts` (smoothed miss rates with decay) and `practice/symbol-drill.ts` (real fragments by set cover + templates) build the drills.
- **Cards** (`practice/srs.ts`, `ts-fsrs`): cards are replayed from history and card events (`user.json` `srEvents`), never stored; a mastered snippet enters review, later recall attempts are rated by fixed rules (accuracy, hints, hesitations, speed against your own percentiles). `ui/practice/cards.ts` memoises the replay; filters, sorts, the library, stats and the Today panel read it.
- **Recipes** (`practice/recipes.ts`, `ui/practice/RecipeHost.tsx`, `recipe-actions.ts`): a step resolves to an ordinary practice URL query, so every step runs as a normal session; the run (a small state machine) is kept in `user.json` `settings.lastRecipe` and resumes on load, a timed step with its remaining time. Recipes are the fourth preset kind (`AnyKind`) without changing Phase 1's three. The recipe editor sets each step with the setup drawer's own sections (`ui/practice/SetupSections.tsx`, shared with the drawer) and stores it as before (`stepSetup` / `withStepSetup`).
- **Mode defaults** (`practice/mode-defaults.ts`): Settings → fill in the blanks / sprints / symbol drills fill in what a setup leaves out.
- **Compatibility**: every new attempt and `user.json` field is optional (no version bump), `data/transfer.ts` merges the new fields, and `e2e/data-guard.ts` fails any E2E run that touches `data/`.

## Phase 2.5: syntax drills

- **Content** (retired from `content/` by the question track, S6: every drill is a question now, and three sets live on as e2e fixtures in `e2e/fixtures/content/drills/`): `content/drills/` (`kind: drill`, one multi-item file per set); per-item `drill_type`, `expect` / `expect_stdout` / `check`, and `# @setup` / `# @answer` / `# @alt` blocks; the setup is the unit's prefill. Both parsers emit `drillType`, `recall`, `alternatives`, `expect`, `expectStdout`, `check`, `fileTitle` on every unit. `tools/drill_runner.py` checks every item in its own namespace (the validator runs it per drill file); `resolve` problem variants also pass their canonical tests.
- **Engine** (`engine/alternatives.ts`): `evaluateAlternatives()` over accepted answers, and either quote style as an adaptive target (`quoteSwaps` / `adaptQuotes`: same length, so offsets never move). The session evaluates every alternative's layout after each change and follows the first complete (else on-track) one; the ghost switches text with it.
- **Practice**: recall-first units start at fade 3 with the prompt (`ui/components/PromptText.tsx` renders inline and fenced code); `Ctrl+'` reveals (`RECALL_ACTIONS` beside Phase 1's §6.3 table); attempts record `firstKeyMs`, `revealed`, `alt` (optional). `practice/srs.ts`: drills enter review at their first clean recall and are rated by the drill rule; `today().newDrillsLeft`. `practice/drills.ts`: solid / done / to redo / sets / solid over time (pure). `practice/recipes.ts`: modes `drill-redo`, `drill-due`, `drill-new`, `recall-easy` and `SYNTAX_DRILLS_RECIPE` (listed with the file recipes by the indexer). Quick picks are actions (`ui/practice/drill-actions.ts`, `DrillQuickPicks.tsx`). Library → drill sets (`ui/library/DrillSetsView.tsx`), Stats → drills (`ui/stats/DrillPanel.tsx`).
- **My misses**: `data/misses.ts` (pure parse/append/remove), `plugins/misses-store.ts` + `/api/misses` (the server's content folder: the E2E scratch copy in tests), `ui/MissBox.tsx` (non-blocking box), Settings → content. The `process-misses` skill turns entries into drills.

## Data and results

- `data/` holds `history.jsonl` (one attempt per line, append-only, `v`-versioned), `user.json` (marks, settings, presets; rewritten atomically) and `backups/YYYY-MM-DD/` (first write of each day, newest 14 kept). `app/plugins/data-store.ts` owns the files; `data-plugin.ts` exposes `/api/user`, `/api/attempts`, `/api/health`. Schemas and migrations (`app/src/data/schema.ts`, `migrations.ts`) are shared by server and app.
- The app loads history and user state once (`data/store.ts`), writes optimistically, and falls back to an IndexedDB queue when the API is unreachable (header shows "N unsynced"; flushed at start, every 10 s, on focus and when back online). User state and history load separately; if user.json can't be read, the app shows a "data problems" notice and saves nothing to it (the server also keeps a copy of an unreadable user.json in `backups/` before any write). On focus a tab saves its own changes, then reloads user.json, so several tabs don't undo each other.
- `practice/` turns history into mastery (§5.3; drives auto fade; thresholds, idle pause and hesitation time from `settings.practice`, `practice/options.ts`), per-snippet stats (accuracy, CPM, best time, trend, mistake/hesitation/hint rates, changed-since-last), the weakness score, the results heatmap and the session summary. The results screen (`ui/practice/ResultsView.tsx`) shows the attempt as recorded, so its numbers match `history.jsonl` exactly (`e2e/persistence.spec.ts`).

## Question track (`docs/QUESTION_FORMAT.md`, build prompt summarised in `docs/BUILD_LOG.md`)

- **Grading** (`tools/grader/`): `grader.py` is the only grading logic (S1.3 rules, the nine types, solve from blank, the drill checks), imported by the runner workers and by the validator. `runner.py` is a warm worker speaking JSON lines over private copies of its stdio (graded code sees an empty stdin and a null stdout). `app/plugins/grader-pool.ts` keeps two of them (timeouts kill and replace a worker while the other serves; crashes restart; health in `/api/health`), `app/plugins/grader-plugin.ts` serves `POST /api/answer {questionId, answer}` and `POST /api/solve {snippetId, body}`: the server looks the question or snippet up in its own content index, so grading specs and tests never reach the client.
- **Content**: concept files (`content/questions/**/*.yaml`) parsed by `app/src/content/questions.ts` and `tools/questions.py` (cross-checked); the indexer adds `concepts` (full on the server, `publicConcept()` without specs for the client) and `migration` (`_migration.yaml`, old drill ids → questions). The validator proves every question in a process per file (`tools/grader/prove_file.py`); `e2e:questions` submits every standard answer, wrong option and a mutant through the real server.
- **Answering** (`app/src/ui/questions/`): a question session is one practice-run step (`pmode=questions`, source in `q*` URL keys) hosted by `QuestionHost` (intro card for new concepts, one `QuestionView` per item, summary). `QuestionView` holds the per-type inputs (`inputs.tsx`, `ParsonsInput`, `CodeInput` over `editor/answer-editor.ts`), submits, shows feedback, hints (`practice/question-hints.ts`), reveal, Type it (`TypeItOverlay`, the typing engine) and Save my version (user.json `myVersions`, merged into the typing track's alternatives by `AttemptView`). Solve from blank is `SolveView` for `pmode=solve`.
- **Cards** (`practice/concepts.ts`): a concept card is a `CardBase` replayed from question attempts (`data/question-history.jsonl`, `/api/question-attempts`) and mapped drill attempts with the typing cards' FSRS scheduler; `practice/question-session.ts` plans sessions (due, learning flow, new within the budget, weakest) and `pickQuestion` rotates questions. A solution from blank is a `mode: "solve"` attempt on the snippet's own typing card.
- **Integration**: recipe step modes `questions` / `solve` (Concept review, Daily's due concepts, Interview as solve from blank), quick picks (`QuestionQuickPicks.tsx`: drawer, palette, Today), Library → Concepts (`ui/library/ConceptsView.tsx`), Stats → Questions (`ui/stats/QuestionsPanel.tsx`, `practice/question-stats.ts`), Settings → questions.
