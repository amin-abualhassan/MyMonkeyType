# Build log

Resumable state for the Phase 1 and Phase 2 builds. **Resuming? Read this file, `docs/DECISIONS.md`, `docs/PLAN.md` and `docs/PLAN_PHASE2.md` first.** Phase 2 is at the end.

- Fork point: `63ea5370b7bb155633fd22f26975887afa4165c7` (monkeytypegame/monkeytype master, shallow clone)
- Branch: `trainer`. Remotes: `origin` = github.com/amin-abualhassan/MyMonkeyType (private), `upstream-archive` = monkeytype.
- Python: 3.13.6 via `py -3` (also 3.11, 3.12 installed). Node 24.19.0, pnpm 11.21.0.

## Status

| M | Status | Notes |
|---|---|---|
| M0 reset + scaffold | done | see below |
| M1 content pipeline | done | see below |
| M2 typing engine | done | see below |
| M3 persistence | done | see below |
| M4 practice | done | see below |
| M5 appearance and feel | done | see below (feel: §6.5, added by the addendum) |
| M6 library + stats | done | see below |
| M7 content | done | see below |
| M8 acceptance | done | see below |

## M0 (done)

- Old servers on :3000/:3001 (both `vite dev` from this repo's `frontend/`) stopped.
- Asset counts (`tools/import_monkeytype_assets.ts`): **187 palettes**, 52 extra theme CSS files (all palettes flagged `hasCss` have one), **42 fonts** (16 monospace), **20 click sound sets / 148 files**, **4 error sets / 5 files**.
- Caret reference (from `frontend/src/styles/caret.scss`, for M5): line `0.1em × 1.2em`; block `0.5em` wide, behind text; outline `0.5em` with `0.05em` border, no blink; underline `0.5em × 0.1em`; blink = 1 s `caretFlashSmooth` (opacity 0 → 1 → 0).
- Removed Monkeytype app + tooling per prompt; leftovers listed in DECISIONS #8.
- Scaffold: React 19.3, React Router 8.5, Zustand 5.1, monaco-editor 0.58, zod 4.6, yaml 2.9, Vite 8.3, Tailwind 4.3, Vitest 5.1, fast-check 4.11, Playwright 1.65 (installed Chrome), ESLint 10 + typescript-eslint 8.74, Prettier 3.10, TypeScript 6.0.3.
- `start.cmd`/`start.ps1` tested in PowerShell: first run installs, creates desktop shortcut, starts :4545 and opens browser; second run detects health and exits in 0.4 s.
- Real Chrome (Claude in Chrome, user's extensions on): app renders in serika_dark, no console errors, no failed resources.
- Tests: 15 unit (path guard + palettes), 2 E2E.

## M1 (done)

- `content/_vocab.yaml` (kinds, folder→kind map, topics, patterns, structures, sources).
- Parser `app/src/content/parser.ts` (+ `types.ts`), indexer `app/src/content/indexer.ts`, `app/plugins/content-plugin.ts` (`virtual:snippets`, HMR event `mmt:content`), client store `app/src/content/store.ts`.
- `tools/validate_snippets.py`: full §3.4 checks; `--dump` for the cross-check; `--content-dir`.
- Samples (5 files, 7 units): `algorithms/graph/dijkstra.py`, `data-structures/min_stack.py` (prefill), `python/heapq_basics.py` (3 items), `gotchas/grid_aliasing.py`, `problems/trapping_rain_water.py` (prefill).
- Docs: `docs/CONTENT_FORMAT.md`, `docs/STYLE_GUIDE.md`.
- Tests: 48 unit (29 parser incl. 20 malformed fixtures, TS↔Python cross-check on all files + malformed error lines, 2 validator-behaviour tests covering 13 rules), 3 E2E (live reload: add, edit sample, broken file → problems panel, dismiss, delete, no page reload).
- Fixes found by tests: ruff ≥0.15 prints `--> path:line:col` instead of `Would reformat:` (validator now parses both); `body { transition }` made the first paint fade in from transparent (removed; inline first-paint background in `index.html`).

## M2 (done)

- Engine `app/src/engine/` (evaluate, fade, hints, ghost mask, metrics, text). Editor `app/src/editor/` (monaco-setup, vscode-python-rules, python-language, behavior, monaco-options, session, ghost-underlay, theme, editor.css). Practice page (URL params) `app/src/ui/pages/PracticePage.tsx`, `ui/practice/`. Dev: `src/dev/handle.ts` (`window.__mmt`), `/harness.html`.
- VS Code sources: built-in python language-configuration.json @ 2d5f7fd0726c0c452e3d2466fb5480b636d1ad92 (same on main); vscode-python languageConfiguration.ts @ 971d8bf4aa8230cef273b20987a0fcd85e602c39. Both MIT.
- Ghost decision: option 1 (underlay), evidence in ARCHITECTURE.md; option 2 deleted.
- Tests: 168 unit (engine 71 incl. fast-check properties over generated Python and all content; language rules 49), 63 E2E: Monaco rules vs real Monaco (12), samples × 3 presets via planner (21), ghost alignment 3 fonts × 2 sizes + ligatures × 3 scroll scenarios (7), behaviour (18: strict/free, error injection, hints, fade 0–3, blur timer, paste/drop/F1/context menu/suggest, prefill), latency (1), smoke (3), live content (1).
- Latency: p95 0.20 ms per change on 147 lines (4,855 changes), editor ready 215 ms.
- Fixes found by tests: completion now waits for pending closers; Monaco CRLF on Windows; onEnter rules skipped on untokenized lines (forceTokenization); "full" auto-indent disabling outdent; async format-on-type race (sync dedent); StrictMode double session sharing a container; ghost padding zone breaking scroll; ghost horizontal scroll clamped.
- UI gaps noted for M5: the current-line highlight dims the ghost on that line (draw it in the underlay).

## M3 (done)

- Data API `app/plugins/data-plugin.ts` + `data-store.ts` (GET/PUT /api/user, GET/POST /api/attempts, /api/health; atomic user.json, append-only history with id de-dupe, daily backups keep 14). Schemas + migrations `app/src/data/schema.ts`, `migrations.ts`. Client `data/api.ts`, `offline-queue.ts` (IndexedDB), `store.ts` (Zustand, optimistic, flush every 10 s / focus / online), header badge `ui/components/UnsyncedBadge.tsx`.
- Practice logic `app/src/practice/`: mastery + auto fade, stats (per snippet, trend, comparison), weakness score, heatmap, session summary, attempt record + number formats.
- Results screen `ui/practice/ResultsView.tsx` (+ HeatmapCode, Sparkline): numbers, vs best/average, mastery change, heatmap, prompt/complexity/notes/related, again / again at next fade / star / flag / hide / next. Practice page saves on completion, auto fade waits for history.
- Tests: 192 unit (+ data store 10, practice 14), E2E +5 persistence (record round trip with exact result numbers, heatmap + marks to user.json, auto fade after mastery, second server process reads the same state, offline queue survives reload and flushes).
- Fixes: accuracy display floored; heat colours as CSS; auto fade raced the history load.

## M4 (done)

- Engine (part 1): `content/filters.ts` (filters, 10 sorts, sessions, `selectSnippets`), `content/setup-url.ts` (URL codec), `practice/session-runner.ts`, `presets/presets.ts` (3 kinds, built-ins, quick picks, all operations), `content/decks.ts` (file decks).
- UI: setup drawer with live preview (`ui/practice/SetupDrawer.tsx`, `components/FilterControls.tsx`), preset bar, pause menu, session summary, run actions (`ui/practice/run-actions.ts`), Settings page (search; editor behaviour editor, preset managers for 3 kinds, shortcut editor, content problems), command palette (fuzzy), global shortcuts with rebinding and conflict checks.
- Tests: E2E +89: `practice-filters` (40 filter cases incl. URL round trip, picked snippets, 8 sorts, 2 seeded random sorts), `practice-session` (every session option), `presets` (8 operations × 3 kinds via Settings, default preset, rename conflict, quick picks, decks incl. live add/change/delete and a broken deck, save from the drawer), `palette-shortcuts`. Fixtures: `e2e/fixtures/content/algorithms/e2e-hist/` + `decks/e2e-hist.yaml`, helpers `e2e/practice-helpers.ts`.
- Fixes found by the tests and screenshots: Escape in the drawer/palette also opened the pause menu; the hidden filter had two options labelled "any"; a page load replaced the last session (so "continue" never resumed); duplicate headings and a narrow input in Settings; font-size URL key `size` clashed with the session size (now `fs`).
- `pnpm e2e:content` had no spec (its project matched nothing): added `e2e/content/all-snippets.spec.ts` (every snippet × 3 presets); `typing-samples.spec.ts` now types only the five M1 sample files, so the default suite stays fast as M7 adds content.
- Totals: 270 unit, 158 E2E (default), 22 content E2E. `pnpm check` green.
- Real Chrome (Claude in Chrome, extensions on, :4545): practice page, Alt+P drawer, Escape (no pause menu), palette, Settings; no console errors.
- Not in M4: applying appearance presets (M5); checkboxes still use the browser accent colour (M5 theming).

## M5 (done)

- Themes: 187 Monkeytype palettes + 4 VS Code themes (Dark+, Light+, Monokai, High Contrast) in one registry (`theme/palette.ts` `ALL_THEMES`, `theme/vscode-themes.ts`); Monaco theme per theme with syntax colours from the palette, VS Code tokens (the theme's own, else Dark+/Light+ by background) or off; block carets keep the character visible.
- The look in use: `settings.appearance` (saved at once), session `look=`, theme preview; applied by `ui/AppearanceRoot.tsx` (CSS variables, colour scheme, layout, ghost opacity, Monaco theme, sounds). Rules in `theme/appearance-rules.ts`, hooks/actions in `ui/appearance.ts`.
- Both looks: Monkeytype (centred, large, live stats row, focus mode) and VS Code (full width, line numbers, status bar). Fonts (16 monospace), size, line height, ligatures, line numbers, minimap, 4 caret styles, smooth caret, ghost opacity, shape of hidden code, live stats on/off.
- Sounds: 20 click + 4 error sets via Web Audio (`theme/sounds.ts`), previews in Settings.
- Settings: theme picker (search, hover preview, favourites, random now / random per snippet), appearance editor, appearance presets (switching = copying in; default also switches). Command palette: themes (with preview), random theme, fonts, layouts, carets, syntax colours, toggles.
- Tests: unit +205 (every theme × 3 syntax modes, VS Code tokens, appearance rules, sounds), E2E +18 (`appearance.spec.ts`: all 191 themes reach the page and the caret; picker; random per snippet; both looks; font/size/line height/ligatures; 4 carets + smooth; focus mode; live stats; ghost opacity, minimap, shape; syntax colours; sounds incl. error sound via a saved behaviour preset; session look; palette preview; light colour scheme). Totals: 472 unit, 176 E2E, 22 content E2E; `pnpm check` green.
- Screenshot review: both looks × serika dark, serika (light), dracula, VS Code Light+, and Settings. Fixed from the review: the font sample overflowed its column (fieldset min-width).
- Fixes found by tests: "random theme" with only the current theme favourited returned the same theme.
- Real Chrome (Claude in Chrome, extensions on, :4545): theme hover preview, `look=vscode` session (Dark+, status bar) and back, no console errors.

## M5 feel (§6.5, done)

- Build-prompt addendum (2026-11-26): §6.5 added to PLAN.md, §10 performance row replaced, M5 = "Appearance and feel"; logged in DECISIONS #84–93. M5 had been committed before, so this is a refactor on top; M6 was paused for it.
- Caret: Monaco smooth caret at Monkeytype's speeds (fast 85 / medium 100 / slow 150 ms, ease-out, default fast), solid while typing, Monkeytype blink after 1 s idle. Scrolling: smooth; Monkeytype look keeps the typing line at 33% (adjustable) and glides there; no scrollbars in that look. Optional typed-character fade-in (off). Focus mode fades in 150 ms, also back on pause. Each attempt cross-fades in (120 ms).
- No React while typing: `LiveStats` (DOM writes at ≤10 Hz in rAF, fixed widths), self-updating run progress, no per-key subscription in `TypingView`; dev `<Profiler>` commit counter. Fonts preloaded at start (remeasure only if late).
- Tests: `e2e/smoothness.spec.ts` (6): 160 WPM paced run on the 150-line snippet: keystroke → painted frame p50 6.3 / p95 8.2 / p99 9.2 ms (budget 16 / 25), 0.00% dropped frames, no long tasks (Long Tasks API and CDP trace), no layout shift outside the editor, 0 React commits; caret glides (3+ frames, no jump) and blinks only when idle; typing line held at a third with the ghost in sync every frame and ≤1 line per frame; a snippet that fits never scrolls; key / free-mode underline / strict flash visible on the next frame with no shift; next snippet ready in ~20 ms with the fade. Appearance spec: smooth caret speeds. Default E2E: 183 passed.
- GIF: `pnpm e2e:gif` → `e2e/screenshots/smooth-typing.gif` (1330 frames at 30 fps, ~120 WPM, Monkeytype look, serika dark). Reviewed via stills and a 12-frame contact sheet; brightness per frame 61.98–63.25, largest frame-to-frame change 0.44 (no flicker). The first recording showed Monaco's scrollbar flashing in on every glide → scrollbars hidden in the Monkeytype look, re-recorded.

## M6 (done)

- Stats page `ui/pages/StatsPage.tsx` on `practice/overview.ts` (totals, streak, daily series, mastery by category, missed characters, calendar, recent) and `ui/stats/charts.tsx` (line chart with crosshair tooltip, stacked bars, ranked bars, calendar grid, table view on each).
- Library page `ui/pages/LibraryPage.tsx`: sortable table (8 columns), shared filters (`components/FilterSections.tsx`, extracted from the drawer), search, selection → practise, preview (meta, prompt, highlighted code, notes, stats, practise / star / flag / hide / open in VS Code).
- Settings "data": export (JSON bundle) and import (merge or replace) — `data/transfer.ts`, `POST /api/import`, `DataStore.importData` with a pre-import backup.
- Tests: unit: overview 6, transfer 4, import store 3, token styles 1, chart y-range 2; E2E +27: `library.spec.ts` (13 incl. 7 column sorts × asc/desc/off), `stats.spec.ts` (4, numbers worked out from the API), `data-transfer.spec.ts` (3; puts the history back). Totals: 488 unit, 202 E2E, 22 content E2E; `pnpm check` green.
- Screenshot review (library with preview, stats with a tooltip; Monkeytype dark, Monkeytype light, VS Code Dark+) found and fixed: light themes turned dark below the first screen (html background), invisible "not mastered" / empty calendar cells, preview code not highlighted on a fresh load (Monaco token CSS), search placeholder looked like text, wrapping dates.
- Real Chrome (your data, :4545): library and stats render; found a bug the e2e history couldn't show: with one day of practice the speed chart's ticks collided (duplicate React keys in the console) and the point sat on the edge → `yDomain` pads a flat series (unit-tested); the library and stats specs now fail on any console error.

## M7 (done)

- Skills: `.claude/skills/add-snippet`, `content-batch`, `validate-content` (SKILL.md each).
- 7 parallel subagents (one per folder; problems in two halves), each validating its own files; integration here: vocabulary unchanged, cross-links added (LRU cache ↔ problem, Cheapest Flights → Bellman-Ford, Kruskal → union-find), `patterns/backtracking/` renamed to `patterns/combinatorics/` (blocked-word substring), one clever walrus idiom replaced with the standard `next(…, None)`.
- **128 practice units in 102 files** (target ~106; every category ≥ 80%): python 31, gotchas 10, boilerplate 6, data structures 15, algorithms 27, patterns 19, problems 20 (the 19 listed NeetCode 150 problems + Trapping Rain Water).
- `pnpm validate`: OK, 102 files, 128 units (every file's own tests pass). Parser cross-check: OK. `pnpm e2e:content`: 385 passed (128 units × 3 presets + 1), 100% accuracy, no stuck states, 10.1 min.
- The new content exposed a lag in the setup drawer: ticking a box showed the old state for a moment (router transition + heavy render) → same-frame local copy in the drawer, and the attempt behind the drawer no longer rebuilds while it is open (DECISIONS #106–107).

## M8 (done)

- **Clean install:** a fresh `git clone` of `trainer` at the M7 commit, `pnpm install --frozen-lockfile`, `pnpm check`: green (DECISIONS #109), with the running app and this working copy untouched.
- **Independent review** (a subagent with no context from the build, reading PLAN.md and the code): its findings were fixed in DECISIONS #110–#125, each with a regression test in `e2e/review-fixes.spec.ts` (14 tests), unit tests (data store, presets, practice options, metrics) and tighter content tests. The fixes cover:
  - data safety: an unreadable user.json and a torn history line;
  - several tabs;
  - starting sessions from Library, Stats and the palette;
  - `/` carrying on, and timed sessions across a reload;
  - a snippet that leaves mid-session;
  - focus after overlays;
  - submit and speed for part-typed attempts;
  - free-mode error counting;
  - the heatmap with prefill off;
  - preset repair;
  - practice options in Settings;
  - the repo-wide path guard (`trackday.css` removed; extra themes 52 → 51);
  - Monaco pre-bundling.
- **One unit test's expectation changed:** `practice.test.ts` now expects speeds `[500, 500, 400]`, because best, last and average speed now count finished attempts only (#117). The rule changed; the test wasn't loosened.
- **One E2E test fixed (the test was wrong):** "stats: practise these" read the weakest list before it had rendered (0 items) and failed once in a full run. It now waits for the list, and also checks that the first snippet started is the first one listed.
- **Focus after overlays:** the first full `pnpm check` failed once on the focus test. Keys typed right after the pause menu closed were lost, because focus came back one frame later. Focus now returns in the same commit (#116); the test passed 5/5 in a row, then in the full check.
- **§10 visual:** `pnpm e2e:screens` (new) shoots practice (part typed), results, library, stats, settings and the setup drawer, in both looks × three themes: Monkeytype look with serika dark, serika and nord; VS Code look with Dark+, Light+ and dracula. That is 36 screenshots in `test-results/screens/`, and the run fails on console errors.
  - Reviewed as contact sheets. Nothing broken.
  - In light themes, unselected filter chips are faint. That is the theme's sub colour on its sub-alt bar, the same as Monkeytype's own config bar, so it was kept.
- **Content typing:** `pnpm e2e:content` now also types one strict run per snippet with a wrong key mid-snippet (exactly 1 error, still completes) and one prefill-off run per snippet with a prefill, rotating presets.
- **Real Chrome** (Claude in Chrome, the user's Chrome with extensions, app on :4545): console clean, no blocked requests. A snippet was typed in strict and free mode, with theme and preset switches.
  - This run found the stuck strict-mode bug after a wrong closing bracket (#108, now with a regression test).
  - GIF of the strict-mode run in the Monkeytype look: `e2e/screenshots/strict-run-chrome.gif`.
- **Your data after acceptance:**
  - the two attempts the acceptance runs added were removed from `data/history.jsonl` (a copy was kept in the session scratchpad before the cleanup);
  - the appearance changed during the check was reset;
  - `lastSession` is the acceptance run's.
  - `data/` is committed on purpose.
- **Result:** `pnpm check` green: typecheck, lint, 617 unit tests, `pnpm validate` (102 files, 128 units), 217 E2E (5.2 min). `pnpm e2e:content`: 539 passed in 10.0 min (128 units × 3 presets, 128 strict wrong-key runs, 26 prefill-off runs, plus 1), 100% accuracy where expected and no stuck states. `pnpm e2e:screens`: 6 passed (36 screenshots). The content run came before the focus fix, which touches only the practice page, not the engine, editor or content.

## Key paths

- App: `app/` (Vite root), `app/vite.config.ts`, plugins in `app/plugins/`.
- Assets: `app/src/theme/palettes.json`, `app/src/theme/extra/` (+ `manifest.json`; 51 files), `app/src/assets/fonts/` (+ manifest), `app/src/assets/sounds/` (+ manifest).
- Blocked-word matcher: `tools/blocked-words.ts`; path guard: `tests/path-guard.test.ts`.
- E2E config: `playwright.config.ts` (port 4546; `e2e/prepare.mjs` makes scratch `e2e/.tmp/content` + `e2e/.tmp/data`).
- Content: parser `app/src/content/parser.ts` ⇄ `tools/validate_snippets.py` (keep in sync; `tests/content-crosscheck.test.ts`).
- Practice E2E fixtures: `e2e/fixtures/content/algorithms/e2e-hist/` (h1..h4, history worked out in `e2e/practice-helpers.ts`) and `e2e/fixtures/content/decks/e2e-hist.yaml`.
- Typing tests: planner `e2e/planner.ts`, runner `e2e/typing.ts`; 150-line fixture `e2e/fixtures/content/algorithms/e2e_long150.py` (copied into the e2e scratch content only).

## Open issues

- (none)

---

# Phase 2 (docs/PLAN_PHASE2.md)

- Branch `phase2` from `main` = e6129fd51. Long runs in a second checkout: `../MyMonkeyType-run` (git worktree, detached at the commit under test; `pnpm install --frozen-lockfile` there after lockfile changes). DECISIONS #126.
- `data/` backed up to `data/backups/pre-phase2-20261127-114440/` before any Phase 2 code ran (history.jsonl sha256 d89b2bfd…, user.json fa82f6f3…); the user's practice since the Phase 1 merge was committed first (22519caf0).
- Content writers run in isolated worktrees from Q0 on (DECISIONS #127); wave 1 = batches A–F (problems), wave 2 = G–K.

## Status

| Q | Status | Notes |
|---|---|---|
| Q0 pre-flight | done | see below |
| Q1 engine generalisation | done | see below |
| Q2 chunk practice | done | see below |
| Q3 cloze | done | see below |
| Q4 sprints + symbol drills | done | see below |
| Q5 spaced repetition | done | see below |
| Q6 Today + recipes | pending | |
| Q7 integration | pending | |
| Q8 content | pending | writers started early (wave 1) |
| Q9 acceptance | pending | |

## Q0 (done)

- Baseline on unchanged `main` code (e6129fd51 + the data snapshot): `pnpm check` green (typecheck, lint, 617 unit tests, validate 102 files / 128 units, 217 E2E in 5.4 min); `pnpm e2e:content` 539 passed in 11.9 min (closes Phase 1's gap: its content run predated the last fix). Nothing red.
- Data isolation: already in place since Phase 1 (`MMT_DATA_DIR` → `e2e/.tmp/data`, also for the media projects and the second-server persistence test). Proven on every run by the new data guard (DECISIONS #134), which fails the run if `data/` changes and logs `data guard: data/ unchanged (N files, byte-for-byte)`.
- `docs/PLAN_PHASE2.md` added verbatim. Problem lists, authored-blanks syntax (both parsers + validator, 5 malformed fixtures, a valid-blanks cross-check), the cross-check report and the "problems need a prefill" rule were done in Q0 so the content writers could start (DECISIONS #127–#133).

## Q1 (done)

- Engine: `engine/locked.ts` (layouts, gap tracking through edits, per-gap §4.2), `engine/tokens.ts` (lexer, semantic classes, structural spans), `engine/fade-styles.ts` (lines / identifiers / first letters / blocks, hidden share), `engine/ghost.ts` `layoutRuns`. `content/_api.yaml` (13 modules, 77 methods) and `content/_lists` in the content index.
- Editor: `session.ts` runs every attempt through a locked-range layout (prefill = one locked range); edits to locked text reverted and not counted; caret kept in gaps; auto jump + Tab / Shift+Tab; strict mode locks completed gaps; padding (injected text, view zones) keeps locked text in place; per-gap results (first try, errors, hints). `editor/tokens.ts` adds Monaco token types.
- Planner: `planKeys` knows the locked character after a gap (auto-close), `planGaps`; harness sessions (`/harness.html`).
- Gate: `pnpm check` green in the second checkout (661 unit, 256 E2E: 217 + 39 locked ranges, 5.9 min); `pnpm e2e:content` 769 passed in 14.5 min (539 Phase 1 + 230 gap/chunk). Pushed 7fb287e0b.
- Tests: unit 630 → 667 (locked ranges incl. 2 × 400 fast-check runs over all content × 3 presets, tokens, fade styles, ghost runs); E2E `locked-ranges.spec.ts` (39: token gaps + chunks × 5 samples × 3 presets, locked edits, caret, navigation in both modes, Tab indent, padding alignment); every Phase 1 engine/editor test unchanged and green (typing, behaviour, ghost alignment, latency, persistence: 54 passed before the commit). `e2e:content` + 230 runs (128 gap mode, 102 chunk), all green.

## Q2 (done)

- `practice/worst-lines.ts` (line scores, worst window, block widening, struggling), `practice/attempt-kinds.ts`; mastery and speed stats ignore chunks/cloze/other styles; session runner: repeat until N clean in a row (`cleanStreak`).
- Setup: Phase 2 session settings + URL keys (DECISIONS #151), `ModeSettings` in the drawer, "has struggling lines" filter.
- Entry points: results "practise worst lines" / "select lines…" (drag on the heatmap), library preview drag + "practise selection", palette "Practise worst lines of …". Results show the chunk's lines and the clean streak.
- Recording: `mode: "chunk"`, `chunk: {startLine, endLine}` (optional attempt fields, DECISIONS #145).
- Tests: unit +9 (worst lines); E2E `chunk.spec.ts` (5: results → worst lines → 3 clean → done, streak reset, select lines, library selection, struggling filter).

## Q3 (done)

- `engine/cloze.ts`: strategies, authored blanks, density with seeded picking (DECISIONS #153–#154). Authored blanks: both parsers + validator + cross-check (done in Q0).
- Practice: `pmode=cloze` with strategies / density / show length in the drawer; blanks as placeholders sized to the answer; hints reveal the current blank's next token in place; Tab / Shift+Tab between blanks; per-blank first try, errors, hints recorded; results list each blank.
- Tests: unit +7 (candidates per strategy, authored, token alignment over all content, determinism, density ±5% × 300 fast-check runs, no touching blanks); E2E `cloze.spec.ts` (6: placeholders, both mistake modes with Tab navigation, first try recorded, hint, show length off). `e2e:content` gains a cloze run per unit (medium, every strategy, seed 13, strict/free alternating) and fade-style runs for 25% of units × 3 styles.

## Q4 (done)

- Streams: `ui/practice/StreamView.tsx` (one editor area, items advance on completion, countdown or count, next-item strip, end screen with per-item misses and comparison with previous streams of the same source), `StreamHost.tsx` (sprint items from the setup or idioms+gotchas ≤6 lines; drill items), `practice/stream.ts` (summary, comparison). Sprint summaries in user.json `sprints` (DECISIONS #159).
- Weak symbols: `practice/weak-symbols.ts` (smoothed rates, decay, trend, series), Stats "weak symbols" panel (top 20 with sparklines, keyboard heat). Symbol drills: `practice/symbol-drill.ts` (fragments, set cover, 45 templates, general-set fallback under 500 characters).
- Tests: unit +9 (weak symbols, drills); E2E `stream.spec.ts` (4: counted sprint of 10 with records + summary + comparison, timed 15 s sprint, symbol drill from a history of misses + stats panel, next item ready in 11–14 ms).

## Q5 (done)

- `ts-fsrs` 5.4.2 (DECISIONS #166). `practice/srs.ts`: settings, events, recall attempts, rating rules, replay (`replayAll` / `cardAt` / `deriveCards`), today, forecast, true retention, state counts, review fade.
- UI: `ui/practice/cards.ts` (memoised replay, card actions, forget-mastery for Phase 1 mastery); SR filters + sorts in the drawer/library/presets/URL; library columns + card drawer (`ui/library/CardDrawer.tsx`); Stats SR panel; Settings → spaced repetition; review fade under auto fade.
- Tests: unit +12 (rating rules at every threshold boundary, recall attempts, learning → review at the mastery moment, a fixed history replays to fixed ratings/dates, first review of the day (on/off), bury/suspend/unsuspend/reset/forget, today/forecast/retention, 5,000 attempts < 200 ms); E2E `srs.spec.ts` (4: filters + sorts, library columns + every card action with undo + user.json events, library sorts, stats panel).

## Q6 (done)

- Today panel (`ui/practice/TodayPanel.tsx`): due / learning / new counts and the estimated time, "start today" (the default recipe), "all caught up" with the next due time and extras, collapsible (remembered), "resume" for a recipe set aside.
- Recipes (`practice/recipes.ts`, `ui/practice/RecipeHost.tsx`, `recipe-actions.ts`): four built-ins + file recipes, steps resolved to practice queries, interstitials, summary, resume incl. a timed step's time left (DECISIONS #174–#179); recipe editor in Settings, palette "Start recipe: …"; import/merge keeps srEvents, sprints and recipe presets (#180).
- Tests: unit +26 (`recipes.test.ts` 10: step resolution, estimates, the run state machine; `recipe-presets.test.ts` 15: preset operations, user.json round trip, recipe files, reorder; merge of Phase 2 user data); E2E `recipes.spec.ts` (3, also passed 3× repeated: Today → Daily → summary with a seeded due card, editor + preset operations + palette, reload mid timed step resumes with the time left).
- Fixed on the way: the sprint countdown stayed at its start value in development builds (the stream state was dropped by React's StrictMode remount; now held per component). `stream.spec.ts` now checks the countdown runs.

## Q7 (done)

- Every mode reachable: drawer (practice mode select), quick picks (Symbol drill, Cloze review presets; Daily and Worst lines actions), palette (practice modes, recipes, start today, worst lines), practice presets keep their mode (DECISIONS #182). Settings sections: spaced repetition, fill in the blanks, sprints, symbol drills (`settings.modeDefaults`).
- Library card columns made opt-in after the Q5 gate showed Phase 1's library test pinning the table (#181).
- `e2e:screens` adds Today, recipe interstitial, recipe editor, cloze, sprint, symbol drill, card drawer and weak symbols (both looks × 3 themes, 6 runs green, reviewed). `e2e/smoothness-modes.spec.ts`: sprint and cloze at 160 WPM, keystroke → frame p95 < 16 ms, next item / next blank < 100 ms (measured: sprint p95 7.1 ms, next item 15–35 ms; cloze p95 8.5–9.0 ms, next blank ≤ 20 ms). `e2e/modes-reachable.spec.ts` (5). README and ARCHITECTURE describe Phase 2.

## Q8 (done)

- Merged the 11 content batches (184 new files, all additions): **325 practice units** in 286 files. By folder: problems 167, python idioms 52, algorithms 38, patterns 26, data structures 18, gotchas 18, boilerplate 6. Top topics: array 70, graph 53, string 53, dp 44, recursion 41, hashing 37, sorting 34, tree 27.
- Lists (`content/_lists/`, retrieved 2026-11-27): **NeetCode 150 150/150, Blind 75 75/75, Grind 75 75/75** (union 167 problems, none off-list). Every problem's `sources` matches the lists by slug (one fix: trapping-rain-water is on Grind 75); `tests/list-coverage.test.ts` keeps it so. Coverage: Library strip (list × practised / not yet) and Stats "list coverage" panel (practised and mastered per list).
- Targets: advanced algorithms (Tarjan, Kosaraju, bridges + articulation points, A*, 0-1 BFS, Manacher, Z, sparse table, LCA by binary lifting, matrix power, Hierholzer, topological sort with cycle report, Fenwick range update) and DP families (bitmask TSP, digit, interval, tree, subsequences ×2, state-machine stock) all present; +20 idioms; +8 gotchas.
- Correctness: `pnpm validate` OK; **cross-checks in 148 of 167 problem files** (seeded brute-force comparisons, 200+ cases); every problem has a prefill; authored blanks in 147 of 147 new problems (target 30%). Mutation spot-check (`tools/mutation_check.py`, seed 2026, 20 new problems × up to 3 mutants): **53/58 killed (91%)**, every file killed at least one; the 5 survivors are equivalent mutants (union-by-rank tie handling ×3, a spare array slot, `>=` vs `>` on equal heap values).
- `e2e:content` split at the 40-minute budget (DECISIONS #183): core `e2e:content` (1,476 runs: 3 presets + strict wrong key + prefill off) and `e2e:content:extended` (1,175 runs: gaps, chunks, cloze, fade styles). Times: see the Q8 gate below.

## Q9 (done)

- Gate on the Q7/Q8 commit: unit 929/929; E2E 286/287 (Phase 1's "filter: kind" listed only 40 of 52 idioms in the drawer preview: cap raised to 400, DECISIONS #185).
- Independent review (subagent; engine, FSRS, recipes, 20 random new content files): cloze clean over 5,850 generated runs; the 20 content files correct; 10 findings fixed with regression tests (DECISIONS #186): unit +4 (reset re-entry, new-card budget, hidden snippets, causal ratings) and recipe/limit tests; E2E +7 (End past an auto-closer ×2, skip if empty, reload on last results, paused sprint clock, items kept across a resumed stream, Interview cap label).

- Real-Chrome check (Claude in Chrome, the user's Chrome with its extensions) against an **isolated data folder** on port 4560 (`MMT_DATA_DIR` in the session scratchpad; `/api/health` confirmed it): Today panel; Daily recipe (timed 60 s sprint ending on its own, due reviews passed over, new cards, symbol drill, worst lines passed over, summary); cloze with auto-jump, Shift+Tab and Tab; a 15 s sprint to its end screen; worst lines from an attempt's results (chunk of lines 3–5, until 3 clean); the card drawer; Stats, Settings, Library with no console errors. GIF: `e2e/screenshots/daily-recipe-real-chrome.gif`. Found and fixed: a stream step mounted from a stale URL (a symbol drill came up as a sprint), early-ended stream steps lost their items, estimates averaged in sprint items (DECISIONS #187; E2E +2, unit +1). `data/` byte-identical before and after, and identical to `data/backups/pre-phase2-20261127-114440/` (no migration was needed: every Phase 2 field is optional).

- Content gate on the review-fix commit: core `e2e:content` 1,466/1,476 in 32.8 min; the 10 failures were 3 new problems with brackets inside strings, where the editor's auto-closer made a correct key count as wrong (DECISIONS #188, fixed in the session; E2E +2). Final gate below.

- Final gate, first pass (`0e8e0a28c`): check 295/296 (a recipe test depended on today's new-card budget left by earlier specs: made independent); core content **1,476/1,476** (31.2 min); extended 1,170/1,175 (16.0 min): 2 cloze blanks before a locked closer, an f-string gap, 2 chunk windows of blank lines — fixed in the session and in `linesLayout` (DECISIONS #189; E2E +3, unit +1).

- **Final gate on `b56ba2c9b`**: `pnpm check` green (typecheck, lint, unit **936/936**, validator OK, E2E **299/299** in 8.6 min); `e2e:content` **1,476/1,476** (31.9 min); `e2e:content:extended` **1,175/1,175** (16.1 min); `e2e:screens` 6/6 (84 screenshots, no console errors, reviewed). Budgets: sprint keystroke → frame p95 7.1 ms, next item 15–35 ms; cloze p95 8.5–9.0 ms, next blank ≤ 20 ms (Phase 1's §6.5 budgets still pass in `smoothness.spec.ts` and `latency.spec.ts`).
- Real-Chrome re-check after the editor fixes (isolated data, port 4560): brackets inside strings in strict mode, the cloze blank before a locked closer, no console errors.
- `data/`: byte-identical to `data/backups/pre-phase2-20261127-114440/` (`history.jsonl`, `user.json`); no migration was needed. Every E2E run reported "data guard: data/ unchanged".

## After Phase 2: your answers to the open questions (2026-11-27)

- Library card columns on by default; recipe steps edited with the setup drawer's own controls (no query text; "use last setup" kept); Interview mode's cap from when the problem is shown, visible from the start (DECISIONS #190).
- Tests: unit +2 (a step as a setup and back for every built-in step; filters vs options, use last setup); E2E: recipe editor rewritten to point and click (topic chip, mistake mode, cloze density; no query fields), use last setup, the cap from when shown (pause stops it, time up with nothing typed is recorded not completed), Interview from the palette shows 24:5x before a key, the drawer's time cap, card columns on by default and toggled off/on (remembered). Phase 1's library test gets the three card cells appended (#190). `e2e:screens` adds a recipe step's settings panel.

- Gate: the random-seeded property "every gap of a random layout types to completion" (`app/src/engine/locked.test.ts`) hit `lc.valid-parentheses` (seed 542944029): its simplified editor model still auto-closed a bracket typed inside a string literal, which the session stopped doing in the content-gate fix (DECISIONS #188). The model now follows the session's rule; the failing seed replays clean and six fresh random runs pass. The engine itself is unchanged.

- Real-Chrome check (isolated data, port 4560): the library shows its card columns by default, and at 1,366 px they overflowed the table (827 px in a 684 px box) — fixed and covered by an E2E fit check (DECISIONS #190); a recipe step's settings panel with the drawer's chips (37 → 45 matching after adding gotchas), no query fields; Interview mode's cap counting from when the problem is shown (24:57 → 24:54 before any key); no console errors. `data/` unchanged.
- Gate: `pnpm check` on `b85013132` green (unit **938/938**, validator OK, E2E **304/304**); `e2e:content` **1,476/1,476** (29.9 min) and `e2e:content:extended` **1,175/1,175** (15.1 min) on `63953ef4f` (later commits change no app code they exercise: a test model, the library layout, a screenshot option); `e2e:screens` 6/6 (90 shots; the library is now captured at window size, since Chromium repeats a full-page capture past 16,384 px).

## Open issues (Phase 2)

- none blocking. Known gap: "blanks never touch" allows two blanks separated by a single space.

---

# Phase 2.5: Python syntax drills (build prompt of 2026-11-29)

- Source: the user's drill sheet, verbatim in `docs/sources/python-syntax-drills.md`. Branch `drills` from `main` = 9ef12086e.
- `data/` backed up to `data/backups/pre-drills-20261129-104117/` before any drill code ran (history.jsonl sha256 d89b2bfd…, user.json fa82f6f3…, the same as the Phase 2 backup).
- The user practises from `../MyMonkeyType-run` (8 attempts newer than the repo's `data/`): left at b85013132, its data backed up, never touched (DECISIONS #191). Long runs: `../MyMonkeyType-drillrun` (third checkout, own `node_modules`); short E2E specs in the main checkout on port 4547 (`MMT_E2E_PORT`).

## Status

| M | Status | Notes |
|---|---|---|
| R0 baseline | done | ad88f1514 |
| R1 format + engine | done | final gate with R5 |
| R2 practice + misses | done | final gate with R5 |
| R3 drill library | done | 425 drills in 28 sets |
| R4 re-solve variants | done | 82 variants across 38 problems |
| R5 final | done | gate on 2efe2992a + check on 6b3ce393e; merged into `main` |

## R0

- Baseline on unchanged `main` (9ef12086e) in `../MyMonkeyType-drillrun`: `pnpm check` green (typecheck, lint, unit 938/938, validate OK, E2E 304/304 in 10.3 min); `e2e:content` 1,476/1,476 (39.1 min, slower than Phase 2's 30 min because short specs ran alongside on port 4547).

## R1 (done)

- Format: `kind: drill`, `drill_type`, `recall`, per-item `expect` / `expect_stdout` / `check`, `# @setup` / `# @answer` / `# @alt` (both parsers, cross-checked; 15 malformed drill fixtures). Validator: per-item checks in `tools/drill_runner.py`, canonical tests for `resolve` variants.
- Engine: `engine/alternatives.ts` (alternatives, either quote style); session: alternatives, adaptive quotes, reveal (Ctrl+'), time to first key.
- Practice: recall-first fade 3, prompt with code (`ui/components/PromptText.tsx`), expected output, drill rating rule, first-clean-recall entry, new-drill budget, solid/done/redo (`practice/drills.ts`), Settings → drills, drill rules in Settings → spaced repetition.
- Samples: 8 drills in `content/drills/27_gotchas.py` (2 write, 2 predict, 2 fix, 2 translate), 2 re-solve variants of Contains Duplicate.

## R2 (done)

- Recipe **Syntax drills (15 min)** (`SYNTAX_DRILLS_RECIPE`, listed with the file recipes; the four built-ins stay as Phase 2's tests pin them): drills to redo (latest recall in 7 days rated Again), due drills, new drills from the first unfinished set (learning items first, then new ones within `srs.newDrillsPerDay`), 1–2 easy problems at fade 3; every step skip-if-empty. Daily's new cards and Today's counts leave drills out.
- Quick picks as actions (drawer row, palette, Today): Syntax drills, Drill set…, Mixed drill review, Predict the output, Fix the bug, Re-solve from blank, Drill sprint. Palette also: every drill set, "Note a miss", "Reveal the answer".
- Sprints carry each drill's prompt, setup, recall fade (auto → 3), alternatives and time to first key; fill in the blanks leaves drills out unless the filters ask for them.
- Filters `dtype`, `dset`, `solid` (drawer, library, presets, URL). Library → drill sets (`?view=sets`); Stats → drills.
- My misses: `/api/misses` (content folder of the server), the note-a-miss box (results, Today, palette, Settings → content with delete), `process-misses` skill; inbox seeded with only its header.
- Tests: unit +11 (`drill-recipe.test.ts`: recipe steps, filters, cloze rule, mixed review, misses file) +5 (`prompt-parts.test.ts`); E2E `drills.spec.ts` (7) and `drills-practice.spec.ts` (8: drawer quick picks, drill sprint, cloze + filters, palette, drill sets view, stats panel, note a miss end to end, a Syntax drills recipe run on a seeded history to its summary). Skills: drill rules in `add-snippet` (13–19) and `content-batch`; `tools/drill_mutation_check.py`.

## R3 + R4 (done)

- Written by 12 parallel subagents in isolated worktrees (9 for drill sets, 3 for re-solve variants), each validating and mutation-checking its own files; merged one branch at a time, `pnpm validate` after each. Their worktrees started on `main`, not `drills` (DECISIONS #216), so each moved its branch onto `drills` first. The session running the trees / graphs / recursion writer was cut off before that writer committed: its three files were validated and mutation-checked here and committed (fa26df25c).
- Writers' findings fixed in the tools, each with a test: `@dataclass` in drill code (the runner's namespace is now a registered module, b5dc93177); a mutant that loops forever hung the mutation check (5 s per mutant, 81bb54ed6); ruff's single command line was too long in a deep worktree (batches, 2596d1e09); a unit whose answer is a bare literal (`11`) got no cloze blank (its first line is the blank then, 48aef94ab).
- **Counts** (`node tools/run_python.mjs tools/drills_report.py --markdown`): 425 drills in 28 sets (target 320+ in 26+); predict 52, fix 41, translate 33 (126 non-write; target 70+, 20+ each); every set 13–16 items with 2+ non-write items and mixed difficulty; 69 seed items (all 67 of the sheet's, two split in two) mapped in `docs/sources/drills-coverage.md`, kept true by `tests/drills-coverage.test.ts`. **Re-solve variants: 82 across 38 problems** (target 75+ across 30+), each also passing its canonical problem's tests; the prompt's required ones (Contains Duplicate ×2, Valid Anagram ×3, Two Sum, Group Anagrams ×2) included.

| set | items | write | predict | fix | translate | difficulty | seed |
|---|---|---|---|---|---|---|---|
| Strings: basics | 16 | 11 | 3 | 1 | 1 | e7 h2 m7 | 7 |
| Strings: building and parsing | 16 | 13 | 1 | 1 | 1 | e5 h2 m9 | 2 |
| Strings: interview patterns | 13 | 9 | 2 | 1 | 1 | e4 h4 m5 | 1 |
| Lists: core | 16 | 12 | 2 | 1 | 1 | e8 h2 m6 | 7 |
| Grids and matrices | 16 | 12 | 2 | 1 | 1 | e6 h2 m8 | 2 |
| Dicts | 16 | 12 | 1 | 2 | 1 | e8 h3 m5 | 6 |
| Sets, tuples and hashing | 16 | 12 | 2 | 1 | 1 | e7 h2 m7 | 4 |
| collections | 16 | 13 | 1 | 1 | 1 | e9 h2 m5 | 4 |
| heapq | 15 | 10 | 3 | 1 | 1 | e3 h4 m8 | 0 |
| bisect and binary search | 14 | 10 | 1 | 2 | 1 | e4 h3 m7 | 0 |
| Loops and ranges | 16 | 13 | 1 | 1 | 1 | e7 h2 m7 | 7 |
| Comprehensions and functional | 16 | 12 | 1 | 2 | 1 | e8 h2 m6 | 7 |
| Sorting deep-dive | 15 | 12 | 1 | 1 | 1 | e7 h3 m5 | 4 |
| Numbers and maths | 16 | 11 | 3 | 1 | 1 | e9 h3 m4 | 4 |
| Bit manipulation | 15 | 11 | 2 | 1 | 1 | e3 h4 m8 | 0 |
| Conditions, truthiness and None | 15 | 10 | 2 | 2 | 1 | e7 h3 m5 | 6 |
| Functions and scope | 16 | 10 | 2 | 2 | 2 | e7 h3 m6 | 0 |
| Classes and OOP | 14 | 10 | 1 | 2 | 1 | e6 h3 m5 | 3 |
| Linked lists | 15 | 12 | 1 | 1 | 1 | e7 h3 m5 | 4 |
| Trees | 16 | 12 | 1 | 1 | 2 | e8 h3 m5 | 0 |
| Graphs | 14 | 10 | 1 | 2 | 1 | e4 h4 m6 | 0 |
| Stacks, queues, monotonic | 13 | 9 | 2 | 1 | 1 | e3 h4 m6 | 1 |
| Recursion and backtracking skeletons | 14 | 8 | 2 | 2 | 2 | e2 h4 m8 | 0 |
| DP skeletons | 14 | 10 | 2 | 1 | 1 | e4 h3 m7 | 0 |
| itertools and friends | 15 | 12 | 1 | 1 | 1 | e5 h2 m8 | 0 |
| Printing and debugging | 16 | 12 | 2 | 1 | 1 | e7 h2 m7 | 0 |
| Gotchas | 16 | 2 | 7 | 5 | 2 | e5 h2 m9 | 0 |
| Complexity-aware idioms | 15 | 9 | 2 | 2 | 2 | e7 h3 m5 | 0 |
| **total** | **425** | **299** | **52** | **41** | **33** | | **69** |

- **Mutation spot-check** (D3.4, `tools/drill_mutation_check.py --seed 2026 --count 30 --mutants 4`): 63/68 killed; the 5 survivors are equivalent (`extend` of a one-character string, `-0 == 0`, `rsplit()` without arguments ×2) or bound to the sheet's own values (`isalpha` for `isalnum` on "Hello, World", which has no digits). Over every drill (`--all --mutants 3`): 883/911 killed (97%); all 28 survivors are equivalent on any input (21) or bound to seed values kept as the sheet has them (7: "racecar", "dcba", "Hello, World", a list with no zero). The writers had already strengthened every check their own runs caught.
- Validator: `validate: OK, 393 file(s), 788 practice unit(s)`; unit tests 1,661, all green.

## R5 (done)

- **Gate on 077b0d98e** (`../MyMonkeyType-drillrun`): `pnpm check` green (unit 1,661; validate 396 files / 832 units; E2E 319/319 in 10.8 min). `e2e:content` then failed 6 runs by 1,257: three drills (`compare-count-lists`, `unpack-call`, `count-components`) in every preset. Cause: the suite clicks the middle of the editor, which for a setup taller than its answer is locked text, and keys typed there were dropped (DECISIONS #227; a user clicking the setup hit the same). Fixed with an E2E regression (click on the setup line, then type); the gate was stopped there and runs again on the fixed head.
- **Real-Chrome check** (Claude in Chrome, extensions on, isolated server on port 4560 with scratch data and content; GIF `e2e/screenshots/drills-real-chrome.gif`): Syntax drills recipe (empty steps skipped, new drills from "Strings: basics"), a drill with inline code and "→" expected, single quotes accepted, a predict item (highlighted code block, no expected shown), a fix item, a drill sprint, reveal (rated Again, "1 to redo"), Library → drill sets, Stats → drills, note a miss (saved to the scratch inbox, listed and deleted in Settings). No console errors. Found and fixed: the miss box lost its keys to the editor and named the stream as context (#229, 8126b330f); notes showed literal backticks and drills skewed the time estimate (#230). Rechecked in real Chrome after the fixes: notes render code; a click on the setup then typing completes at 100%.
- **Independent review** (subagent, engine alternatives + 35 random units, `random.Random(31)`): no correctness bug in alternatives or quote adaptation for whole snippets. Findings, all fixed with tests (4c260157c, f7cbefc2f): time in another window never counted against a drill (#222); the first-key clock stopped on any key (#223); the drill median included copies and reveals (#224); `same_value` only compared types at the top level, one-input checks let wrong answers pass, runner state leaked between items (#225: strict compare, isolation, `rerun(...)`; 7 weak checks and grid-dims strengthened, each wrong answer the review found now caught); a gap splitting two literals could swap the wrong quotes, and the prefix rule ignored quote style (#226); worst lines mapped alternative attempts onto the target (#228); two re-solve prompts read out their answer (#231). 33 of the 35 sampled units were fine as they were.
- **Mutation check over every drill** (`--all --mutants 3`, after the fixes): 889/911 killed, exit 0 (no drill whose check catches none of its mutants; before: 883/911, exit 1 on `grid-dims`). The 22 survivors are equivalent on any input.
- Tests added: unit (pickAlternative, gapQuoteSwaps, away and median rules, worst lines with alternatives, estimate without drills), validator (nested types, dict order, recursion limit, `rerun`, prefix in the other quote style), E2E (miss box during a sprint, recall timing, notes as code, click in the setup).
- **Screens** (`pnpm e2e:screens`, port 4547): 6/6 looks, 126 shots, no console errors; reviewed the drill prompt with code, predict (no expected shown), fix, drill results with notes as code, Library → drill sets, Stats → drills and the miss box. One fix: the solid-items chart's axis read "0, 0, 0" with nothing solid yet; a count axis now tops out at an even whole number (c1d0913b5).
- **Gate on c1d0913b5** stopped at validate: `drill.functions.global-fix`'s check calls a function that updates a global and then reads it, which the check's copied namespace hid (the `rerun` change; I had validated only the edited files). Checks run in the item's own namespace again, with `rerun` lent for the check only (50d273617, regression in `validator-drills.test.ts`); full `pnpm validate` OK, mutation sweep unchanged (889/911, exit 0).
- **Data**: the repo's `data/` is byte-identical to the start (history d89b2bfd…, user fa82f6f3…) apart from the additive backup folder. `../MyMonkeyType-run` gained one attempt at 11:55 UTC on `lc.house-robber-ii` (appended; the earlier file is an exact prefix), typed in that copy's own app, which has no drills: your practice, not a test run. Every E2E run's data guard reported `data/` unchanged.
- Agent worktrees (12, all merged into `drills`) removed with their branches.
- **Gate on 07a63d0ee**: unit 1,677, validate OK, E2E 321/322: Phase 1's "the prefill is read-only" (Ctrl+Home, type, the key must be dropped, not counted) failed, because the caret clamp of #227 also caught keyboard moves. Only a mouse click is put back now (2efe2992a); `typing-behaviour.spec.ts` and `drills.spec.ts` 27/27 and the three content drills pass.
- **Final gate on 2efe2992a** (`../g7-*.log`; the laptop ran on battery from about 13:45 to 15:15 UTC, when tests ran at half speed):
  - `pnpm check`: unit 1,677, validate OK (396 files, 832 units), E2E 321/322. The one failure: `typing-samples` · vscode · `py.heapq.push-pop` waited 30 s for the page's session (passed in the other presets in 2 s, and 9/9 on rerun).
  - `e2e:content`: 3,733/3,734 in 2.0 h. The one failure: vscode · `drill.bisect.first-greater` waited the whole 10 min for the page's session while on battery (the 52 tests after it passed in the same 8 minutes, and the battery drained half as fast: the machine was asleep); 8/8 on rerun.
  - `e2e:content:extended`: 2,686/2,687 in 37.7 min. The one failure was real, in the test helper: `drill.stacks-queues.guard-short-circuit`'s answer `[]` has no token that may be a gap on its own, so gap mode had nothing to type. The helper now blanks the first line with code then, as cloze does (6b3ce393e); the only unit affected.
- **`pnpm check` on 6b3ce393e** (the merged head's code, on mains power): typecheck, lint, unit 1,677, validate OK, E2E 322/322 in 10.1 min. The three tests above on that head: 15/15 (all presets, strict, gap mode, cloze, fade styles). Every run's data guard: `data/` unchanged.
- Merged into `main` and pushed.

---

# Question track (build prompt of 2026-11-29)

The prompt (replacing an earlier "check mode" idea), in short:

- **Two tracks** sharing spaced repetition, recipes, stats and Today: the typing track (unchanged, graded by text) and a new **question track**, graded by running real Python or by a verified answer key. The drills move there.
- **S1 execution**: a pool of 2 warm Python workers (`tools/grader/runner.py`) supervised by the dev server; JSON lines; fresh globals per job; stdout/stderr capped at 64 KB; 3 s timeout → kill, respawn, the other worker keeps serving; crash recovery; health in `/api/health`; p95 < 250 ms warm. **One grader** (`tools/grader/grader.py`) used by the runner and the validator. `POST /api/answer {questionId, answer}`: the server looks the question up; the client never sends grading specs. Rules: `expect` (last expression → single-name assignment → one printed line; equality plus type), `expect_stdout`, `check`, `tests` (first failing assertion with inputs, expected vs got), `requires` / `forbids`; one clear reason per failure.
- **S2 content**: `content/questions/<topic>/<concept>.yaml`, one concept per file with several questions; strict schema in TS (zod) and Python, cross-checked; `docs/QUESTION_FORMAT.md`. Nine types: write, predict, choice, fill, fix, parsons, trace, pattern, complexity (validator proofs per type; `breakit` reserved). Feedback (S2.3): verdict and reason, standard answer, "your version differs" + Save my version (also accepted by the typing track), the picked option's why and the concept's notes, Next / Try again (first submission decides), Type it, optional auto-advance. Hints (S2.4): `Ctrl+;` type-specific hint, `Ctrl+'` reveal; either rates Again.
- **S3**: the card is the concept (extends `deriveCards`, pure and deterministic); learning = notes + worked example → a recognition question → a production question (both right on first submission → review); review picks a question avoiding the last 2 types/questions, type weights (production 2×), reshuffled options; ratings Again / Hard / Good / Easy by per-type time thresholds; attempts record track, ids, type, answer (4 KB), verdict, times, hints, matchedStandard, wrong option.
- **S4** keyboard-first answering UI per type. **S5** solve from blank (tests on the server; recall attempt on the snippet's card; quick pick, recipe mode `solve`, Interview mode = solve from blank, 25 min). **S6** migrate every drill into concepts (`_migration.yaml` carries history), retire drills from the typing track, `process-misses` writes question files. **S7** recipe modes `questions` / `solve`, Concept review recipe, Daily questions step, Syntax drills → Concept review, quick picks per type, Misconceptions, Library → Concepts, Stats → Questions, filters, Today counts. **S8** content: ≥220 concepts, ≥950 questions (per-type minimums, production ≥50%, a pattern question per problem), mutation spot-check of 50. **S9** tests (pytest grader, runner, proofs, schema cross-check, `e2e:questions`, UI E2E, migration fixture, screens). **S10** milestones X0–X8; X8 = full gates, independent review, real-Chrome check, `data/` untouched, :4545 serving `main` with the user's real data (merging `MyMonkeyType-run`'s history), merge, report.

## Status

| M | Status | Notes |
|---|---|---|
| X0 baseline | done | see below |
| X1 runner + grader | done | gate on 467c75e79 |
| X2 schema + samples | done | gate on 66fa7a174 |
| X3 answering UI | done | gate on d8863f01d (with X4, X5) |
| X4 concept cards | done | gate on d8863f01d |
| X5 solve + integration | done | gate on d8863f01d |
| X6 drills migration | done | gate: `pnpm check` 340/342 at 885e74a54 (two integration expectations, fixed in 27ff4f50d), e2e:questions 360/360 at c50f13e80 |
| X7 content | done | 403 concepts, 1,944 questions; spot-check 119/123 |
| X8 acceptance | done | final gate 8a6b8af0d; content suites 27ff4f50d; merged into `main` |

## X0 (done)

- Branch `questions` from `main` = 2b581c66c. No `check-mode` leftovers anywhere (branches, stashes, commits, files): nothing to keep or discard (DECISIONS #232).
- `data/` backed up to `data/backups/pre-questions-20261129-220055/` (history.jsonl sha256 d89b2bfd…, user.json fa82f6f3…, unchanged since the Phase 2 backup). The live copy the user practises from (`../MyMonkeyType-run`, served on :4545: history a147c9ec…, 42 attempts, 11 of them drills from tonight) backed up to `…/run-checkout/` and the scratchpad; not touched.
- Baseline on unchanged `main` in `../MyMonkeyType-drillrun`: `pnpm check` green (typecheck, lint, unit, validate, E2E **322/322** in 10.0 min); content suites: `pnpm e2e:content` green in 90 min (22:12 → 23:42), `pnpm e2e:content:extended` green, 2,687 tests in 46 min.

## X1 (done)

- `tools/grader/grader.py` (the one grader: S1.3 rules, the nine types' grading and proofs, solve from blank, the drill checks moved from `drill_runner.py`), `tools/grader/mutants.py`, `tools/grader/runner.py` (warm worker), `tools/grader/prove_file.py` (validator proofs per concept file); `app/plugins/python-path.ts`, `app/plugins/grader-pool.ts` (2 workers, timeouts, crash recovery, health), `app/plugins/grader-plugin.ts` (`POST /api/answer`, `POST /api/solve`), `/api/health` → `grader`. The content plugin keeps the full index on the server and serves the client a public one (no grading specs).
- Tests: pytest `tools/grader/test_grader.py` (59: every S1.3 rule, each type's grading and proof, trace instrumentation, parsons assembly, fill substitution, requires/forbids, exceptions, output caps, state put back between jobs, solve splicing, drill checks), run inside `pnpm test` by `tools/grader/grader.test.ts`; `app/plugins/grader-pool.test.ts` (8: fresh namespaces, timeout → kill → respawn while the other worker serves, crash recovery, raw fd writes can't break the protocol, 24 concurrent jobs, p95 < 250 ms warm, no Python → a clear error); E2E `e2e/grader-api.spec.ts` (5: health with 2 warm workers, solve passes/fails with the failing test named, a re-solve variant runs its canonical tests, an infinite loop times out while the next answer is served, unknown ids refused).
- Validator switched to the shared grader: `validate: OK, 396 file(s), 832 practice unit(s)` and `cross-checks: 230 of 249` exactly as before, plus a `questions:` line.
- Gate on 467c75e79 (`../MyMonkeyType-qrun`, E2E port 4548): `pnpm check` green: unit 1,686, validate unchanged, E2E **327/327** in 11.8 min (the first try stopped at a property test's 5 s timeout while the baseline content suite loaded the machine; it passed on the rerun).

## X2 (done)

- Concept files: `app/src/content/questions.ts` and `tools/questions.py` (identical rules and messages; PyYAML booleans, DECISIONS #239), `app/src/content/question-types.ts` (types, the public view without grading specs #240, parsons lines, fill parts, complexity rows). The indexer loads `content/questions/**/*.yaml` with repo-wide link checks; the validator parses them, checks links and proves each file (`questions: N concept file(s), M question(s) proved`); `--dump-questions` feeds the cross-check.
- `docs/QUESTION_FORMAT.md`: the concept, every type with a full example, the spec rules, what the validator proves, what the client sends.
- Samples: `py.heapq.max-heap` (write, choice with verify, fill, predict, trace) and `pattern.complement-map` (write with tests, fix, parsons with your own indentation and a distractor, pattern, complexity): all nine types.
- Tests: `tests/questions-crosscheck.test.ts` (both parsers on every real file and on a valid fixture plus 48 malformed ones, each failing for its own reason); `pnpm e2e:questions` (`e2e/questions/all-questions.spec.ts`, DECISIONS #242) green on the samples with no surviving mutant; validate: `questions: 2 concept file(s), 10 question(s) proved`.
- Gate on 66fa7a174: `pnpm check` green (unit 1,688, validate with `questions: 2 concept file(s), 10 question(s) proved`, E2E **327/327** in 12.1 min) and `pnpm e2e:questions` 3/3.

## X3 (done)

- Answering UI (`app/src/ui/questions/`): `QuestionView` (prompt with code, the input for each type, submit through `/api/answer`, a "running…" state, feedback: ✓/✗ with the reason and a trimmed traceback or the failing test, the standard answer and "your version differs", the picked option's why, the concept's notes, Next ↵ / try again / type it / save my version, optional auto-advance), `inputs.tsx` (value input with Python colours under a transparent input, numbered options, complexity chip rows, fill blanks as inputs in the locked template, DECISIONS #244), `ParsonsInput` (↑/↓, Alt+↑/↓, Tab / Shift+Tab, x, drag and drop), `CodeInput` over `editor/answer-editor.ts` (Monaco with the user's editor preset, no suggestions, ghost or marks; Ctrl+Enter submits), `TypeItOverlay` (the typing engine on the standard answer, recorded as practice), `QuestionHost` (a question session as one run step: intro card with the notes and a worked example, the questions, a summary). Keyboard handling per DECISIONS #245.
- Hints (`practice/question-hints.ts`, pure): the standard answer's next token (write, fix, the current blank), one wrong option removed (choice, pattern), one line placed (parsons), the answer's type (predict, trace), one wrong chip per row (complexity); `Ctrl+'` reveals.
- Data: `data/question-history.jsonl` via `/api/question-attempts`, offline queue, backups, export/import, `myVersions` in user.json (DECISIONS #243); Save my version feeds the typing track's alternatives for a question linked to a snippet (#246; both parsers check the link).
- Practice integration: `pmode=questions` with the source in the URL (`qtopic`, `qtype`, `qstate`, `qtag`, `qdiff`, `qconcept`, `qid`, `qmis`, `qnonew`; `content/question-url.ts`), runs as one step like a stream.
- Samples: `py.heapq.max-heap` gains `w2` (the snippet's own code, linked to `py.heapq.max-heap`) and `s1` (parsons whose pushes may come in any order).
- Tests: E2E `e2e/questions-ui.spec.ts` (10, keyboard only): choice (wrong pick → its why, the retry not recorded), write (non-standard correct, "differs", Save my version, then the typing track completes on your version), fill (non-standard filler, Tab / Shift+Tab), fix (a different correct fix), parsons twice (moving with Alt+arrows, another valid order; your own indentation, a placed distractor fails with its why), predict with a hint recorded, trace with a reveal recorded, pattern and complexity by number keys and Shift+number, Type it recorded as practice. Unit: hints (5), data store question attempts (2: own file, duplicates, backups, merge / replace import).

## X4 (done)

- `practice/concepts.ts`: settings (`settings.questions`: new concepts a day, type weights, per-type fast/slow thresholds, auto-advance, solve thresholds), the S3 rating rule, solve-from-blank rating, replay input from question attempts and from drill attempts through the migration table, the replay (learning → review, reviews, events, determinism), `pickQuestion` (rotation), `shuffled` (a fresh option / line order on every show, never the authored one). `practice/question-session.ts`: the session plan, misconception concepts, concept "today". `ui/questions/concept-cards.ts`: memoised replay. Settings → questions (`ui/settings/QuestionSettingsEditor.tsx`). The content index carries `migration` (`content/questions/_migration.yaml`, links to unknown questions are problems). DECISIONS #248–#250.
- Tests: unit `practice/concepts.test.ts` (19: every rating boundary per type and from settings, solve rating, learning flow both ways and without production questions, first review of the day, Type it never a review, events on `concept:<id>`, the same answers in any order give the same cards, recorded attempts and drill attempts as input, rotation over 200 seeds, relaxing, weights ≈ 2:1 over 6,000 picks, reshuffling, planning order and filters). E2E `e2e/questions-learning.spec.ts` (2, fixture concepts `e2e.learn` / `e2e.rotate`): a new concept's intro (notes + worked example), recognition, production, then in review; four reviews in a row never repeat a type or question of the last two. Found on the way: a `qstate=review` filter left out reviews that weren't due.
- X3's gate (703d54a43): unit 1,695, E2E 329/337: the drawer's mode list grew (fixed, DECISIONS #252) and 7 appearance tests lost a setting picked as the page opened (a Phase 1 race made likely by the extra load; fixed, #251). Both fixes ship with X5; its gate covers X3–X5.

## X5 (done)

- Solve from blank (`ui/questions/SolveView.tsx`): the prompt, the locked signature over an empty body (`editor/answer-editor.ts` read-only prefix), Ctrl+Enter runs the snippet's tests on the server (`/api/solve`), the first failing test named, the standard solution and notes, try again, Type it (the typing track for that snippet), Interview's cap from when the problem is shown with no hints and the tests at the end (`AttemptCap` takes `onTimeUp`). Recorded as `mode: "solve"` on the typing card (#255; `practice/srs.ts` `rateSolve`).
- Recipes (#253, #254): step modes `questions` and `solve`, Concept review (15 min), Daily's questions step, Interview as solve from blank; `RecipeHost.useQuestionStepContext` plans questions steps.
- Quick picks and palette (`ui/questions/QuestionQuickPicks.tsx`): Concept review, Questions by topic…, Predict the output, Fix the bug, Order the lines, Trace it, Name the pattern, Complexity, Misconceptions, Solve from blank (drawer row, palette group "questions", every topic, "Practise concept: …").
- Library → Concepts (`ui/library/ConceptsView.tsx`, `?view=concepts`): filters by type, state, difficulty, misconception, topic, tag; questions by type, state, due, accuracy, last practised; a drawer with each question's right/answered and last result, and "practise this concept". Stats → Questions (`ui/stats/QuestionsPanel.tsx`, `practice/question-stats.ts`): accuracy and median time by type and by topic, concept states, 30-day true retention, a 14-day forecast, top misconceptions with their why. Today: a concepts row (due · learning · new · time, Concept review, Solve from blank). The setup drawer and a recipe's questions step edit the question source (`ui/questions/QuestionSourceSection.tsx`).
- Tests: E2E `e2e/questions-integration.spec.ts` (5: solve from blank with a failing test then a pass, one attempt recorded on the card; quick picks for a type and Concept review, its due step passed over; palette picks; Library → Concepts with filters, the drawer's numbers and practise; Stats → Questions with the misconception and its why, Today's concepts row, Misconceptions). Phase 2 tests updated where S7 changed the recipes they pin (#253); `pnpm test` 1,714.
- **Gate on d8863f01d** (X3–X5): `pnpm check` green (unit **1,714**, validate OK, E2E **344/344** in 12.6 min), `pnpm e2e:questions` 5/5; data guard: `data/` unchanged.

## X6 (done)

- Drafts first (9f79124bb): `tools/drills_to_questions.py` turned each drill set into `content/questions/python/<set>/_draft.yaml` (every drill as a question with its id, code and specs; `translate` → write with the original in the prompt) and `tools/problems_to_questions.py` drafted a concept per problem. 79ec51d9d retired the drill UI (quick picks, palette, Library → drill sets, Stats → drills, the Syntax drills recipe redirecting to Concept review; #256) and let problems declare `requires` / `forbids` (#257); a subagent backfilled them on all 82 re-solve variants (55 requires, 19 forbids, 8 both; valid_parentheses' two styles differ only in string constants, so both get `requires: [Dict, pop]`).
- Seven migration subagents (4 sets each, in worktrees) grouped every set into concepts of 2–6 drills plus new questions in other types: 161 concept files, 815 questions (the max-heap sample included), all 425 drills kept by id. Fix questions got symptoms, former translate drills got `requires` / `forbids` for the style they asked for, prompts that name a technique enforce it, a few specs got a second input (`rerun`) where a mutant survived; none weakened.
- `content/questions/_migration.yaml` (`tools/build_migration.py`): 425 of 425 drill ids → their question. `tests/questions-migration.test.ts` (7): the table loads, covers every frozen drill id exactly, maps each drill to the question with its id in its set's folder, no two drills share a question, and a drill history replays into the concept cards (clean recalls → production, a later clean recognition → review, a recall with mistakes stays learning, an untouched concept stays new, snippet attempts ignored, nothing without the table) through `conceptAnswers`, the function the concept-card hook now uses.
- The mutant generator learned print-only and bare-condition answers (#259), so the drills' own answers stayed: `print(*row)`, `print(i, x)`, `while cur:`, `return args, kwargs`, `@dataclass`, `sum(f(y) for y in x)`.
- The drills left `content/` (#258): three sets live on as e2e fixtures for the drill engine's tests; `docs/sources/drills-coverage.md` names the question each sheet item became (the `seed` tag moved with them); docs, skills and CLAUDE.md say recall tasks are questions now.

## X7 (done)

- Content subagents in worktrees, each merged after its report: the seven migration agents (X6), four problem-concept agents (167 problems: a pattern, a complexity, a fill and a parsons or write question each; long solutions got a core piece that runs on its own), data structures (14 concepts), graph algorithms (21), other algorithms (14), patterns (25), and 24 choice questions where concepts had none.
- **Totals** (`tools/questions_report.py`, which checks every S8 target): **403 concepts, 1,944 questions**. By type: write 414, predict 166, choice 181 (129 with a `verify` spec, 71%), fill 326, fix 133, parsons 214, trace 84, pattern 225, complexity 201. Production share 56%. By group: Python 161 concepts / 839 questions, patterns 26 / 141, data structures 14 / 82, algorithms 35 / 214, problems 167 / 668; 51 topics. Every concept has at least 3 questions in 2 types; all 167 problems have a pattern question; all 18 data structures and 38 algorithms are in a concept; all 58 vocabulary patterns are covered (two added: `stack`, `k-way-merge`, #260).
- **Mutation spot-check** (`tools/mutation_check_questions.py --seed 2026 --count 50`): 119 of 123 mutants killed; the 4 survivors are equivalent (a uniform offset to every start distance in Bellman-Ford, extra Bellman-Ford rounds, `.pop` where the key is set again right after, `<` vs `<=` where the two ends never meet on an equal value). Agents strengthened specs wherever a non-equivalent mutant survived (a second input via `rerun`, extra tests), never weakened one.
- The mutant generator learned print-only and bare-condition answers (#259), so seven drills kept their own idiomatic answers.

## X8 (done)

- **Independent review** (subagent, grader/runner, rotation/rating, 40 random questions): grader rules match the spec; 39 of the 40 questions right (about 85 alternative answers graded correctly). Findings, all fixed in 27ff4f50d with tests: the API accepted cross-site `text/plain` POSTs, so any page could run Python (#261); an answer could change module state for later answers (#262); options weren't reshuffled per showing (#263); five prompts said "sort `xs`" but graded a value (#265); and minor ones (KeyboardInterrupt crashed a worker, per-blank specs reached the client, fill technique checked before the value, malformed parsons answers gave grader errors; #262, #265).
- **Real-Chrome check** (Claude in Chrome, the user's Chrome with its extensions, scratch data on :4560): a correct non-standard write (✓ with "your version differs" and the standard answer), a wrong choice showing its why, parsons in a valid non-standard order with a distractor excluded by keyboard, a trace value, then Concept review to its summary. It found three things, fixed with tests: the summary counted typing attempts only ("0 attempts · 0 cpm"), revealed questions reported a made-up attempt id to the step (#263), and new concepts came in file-path order, so a beginner started on Fast power and the Sieve (`_curriculum.yaml`, #264). After the fixes: "9 questions · 1 right first time", options in a new order on a second showing, no console errors. Recording: `e2e/screenshots/questions-real-chrome.gif` (50 frames, the cap); the summary: `e2e/screenshots/concept-review-summary-real-chrome.jpg`.
- **Screenshots** (`e2e:screens`, 6 looks × every page, 306 files) reviewed: every question type unanswered / wrong / right, a concept's intro, solve from blank and its feedback, Library → Concepts with its drawer, Stats → Questions, in both looks and three themes each (light ones included). Fixed from the review (#266): verdict reasons show code as code; with 403 concepts the Concepts drawer is sticky and type counts wrap between pairs.
- Two more test fixes on the way, neither weakening an assertion: the integration tests start from an empty question history, and the Concept review tests hold when earlier specs left drill attempts in the typing history (those make concepts learning through the migration table, S6, so a learning question may come before any intro, and today's new concept may already be taken); the summary test still checks the exact number of questions asked.
- **Final gates**:
  - `pnpm check` on **8a6b8af0d**: typecheck, lint, unit **1,189** (50 files), `validate: OK, 368 file(s), 407 practice unit(s)`, `cross-checks: 230 of 249`, `questions: 403 concept file(s), 1944 question(s) proved`, E2E **345/345** in 12.7 min; `pnpm e2e:questions` **406/406** (every question through the real `/api/answer`: standard answers pass, every wrong option fails with its why, a mutant fails); `pnpm e2e:screens` 6/6. Data guard: `data/` unchanged.
  - Content suites on **27ff4f50d** (nothing under `app/src/engine`, `app/src/editor`, `content/` or `tools/grader` changed after it): `pnpm e2e:content` **1,886** passed in 49 min, `pnpm e2e:content:extended` **1,452** passed in 21 min. The baseline's 3,734 / 2,687 included the 425 drills, now questions; the three fixture sets are still typed.
  - Earlier on the way: X6 `pnpm check` at 885e74a54 340/342 (the Concept review integration test under a parallel content run, fixed above), `e2e:questions` 360/360 at c50f13e80.
- **Merged** into `main` as 62ff8551c (tree identical to the tested branch) and pushed.
- **:4545 and the user's data** (#267): both data folders backed up (`data/backups/pre-merge-20261130-022341/`), the run copy's history (42 attempts, 11 drills; main's 22 were its first 22) and `user.json` brought into `data/` with its backups, the run copy's server stopped and its worktree removed, the desktop shortcut repointed, and :4545 restarted from `main` in this checkout: `/api/health` shows `dataDir` `…\MyMonkeyType\data` and two idle graders; `/api/attempts` serves the 42 attempts. Every test and browser check before this ran on scratch data; the data guard reported `data/` unchanged on every gate.
