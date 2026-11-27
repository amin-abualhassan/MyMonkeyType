# MyMonkeyType

A personal, local-only trainer for typing and recalling Python code for coding interviews. You type into a real Monaco editor (the editor in VS Code, LeetCode and CoderPad) with the target code shown as ghost text, and hide more and more of it as you master it. It runs entirely on your machine: no accounts, no network.

## Run it

Double-click **`start.cmd`** (or the `MyMonkeyType` desktop shortcut it creates on first run). It checks Node 24+, pnpm and Python, installs dependencies when needed, starts the app and opens http://localhost:4545. If the app is already running it just opens the browser.

From a terminal:

```powershell
.\start.ps1
```

## What you can do

- **Practise** (`/`): type a snippet over its ghost. **Strict** mode rejects a wrong key (it flashes and counts as a mistake); **free** mode lets you type anything and underlines mistakes. Fade levels 0–3 hide more of the code (auto: one level above what you have mastered). Hints (`Ctrl+;`) reveal the next token, then the rest of the line.
- **Choose what to practise** (`Alt+P`): filter by kind, folder, topic, pattern, data structure, difficulty, source, length, prompt/prefill, and by your history (never practised, accuracy, CPM, trend, mistakes, mastery, starred, flagged, hidden…); sort (curriculum, weakest first, least recent, random…); set the session size (snippets or minutes), repeats, fade, mode and editor/appearance presets. The setup lives in the URL, so any setup is a bookmark. Quick picks and file decks (`content/decks/*.yaml`) are one click away.
- **Results** after every attempt: CPM, accuracy, time, errors, hints, a heatmap of mistakes and hesitations, mastery changes, notes and the prompt.
- **Library** (`/library`): every snippet in a sortable, filterable table with a preview, star/flag/hide, "practise selection" and "open in VS Code".
- **Stats** (`/stats`): totals, speed and accuracy over time, mastery by category, a practice calendar, most-missed characters, weakest snippets, recent attempts.
- **Settings** (`/settings`): editor behaviour (auto-indent, auto-close, dedent rules, suggestions, mistake mode, hints…), 191 themes (all of Monkeytype's plus VS Code Dark+, Light+, Monokai, High Contrast) with live preview and favourites, the Monkeytype or VS Code look, fonts, carets, sounds, focus mode, presets for all three kinds (save, rename, overwrite, duplicate, delete, default, export, import), shortcuts, data export/import.
- **Command palette** (`Ctrl+Shift+P`): jump anywhere, switch presets, themes, fonts, fade, mode, or open a snippet by name.

### Phase 2: recall, not just typing

- **Today** (top of `/`): what is due for review, what you are learning and how many new cards are left, with the estimated time and one **start today** button that runs the Daily recipe. When everything is done it says so and offers a sprint, a symbol drill or your worst lines.
- **Spaced repetition**: every snippet becomes a card once you master it; FSRS schedules its reviews from your attempts (nothing extra to rate). The library's card columns (on by default) show each card's state, due date and recall chance, with a card drawer (review log, reset, bury, suspend, forget mastery); Stats shows a 30-day forecast and your true retention. Settings → spaced repetition sets retention, limits and the review fade.
- **Recipes**: multi-step sessions (Daily, Warm-up, Deep dive, Interview mode, or your own from Settings → recipes, where each step is set up with the same controls as the setup drawer, or a `type: recipe` file in `content/decks/`). Between steps an interstitial says what comes next (`Enter` starts, `Alt+N` skips); a reload resumes where you were, timed steps included.
- **Worst lines**: after an attempt, practise just the lines that cost you most (or select lines on the heatmap or in the library preview) until you type them clean 3 times in a row.
- **Fill in the blanks**: the code is shown with gaps (API names, arguments, conditions, returns, operators, whole lines, or blanks the author marked); type only the gaps, `Tab`/`Shift+Tab` between them. Results list each blank and whether you got it on the first try.
- **Sprints and symbol drills**: short items back to back against the clock; a symbol drill is built from the characters you miss most (Stats → weak symbols).
- **Fade styles**: besides hiding whole lines, hide identifiers, keep only first letters, or hide whole blocks.
- New quick picks (Daily, Symbol drill, Worst lines, Cloze review), palette commands for every mode and recipe, and Settings sections for fill in the blanks, sprints and symbol drills.

Default shortcuts: `Esc` pause/close, `Alt+R` restart, `Alt+N` next, `Ctrl+;` hint, `Ctrl+Enter` submit (free mode), `Alt+P` setup, `Alt+S` star, `Alt+F` flag. All can be rebound in Settings.

## Your data

Everything you do is saved in `data/`: `history.jsonl` (one line per attempt) and `user.json` (presets, settings, stars, flags, hidden; since Phase 2 also card actions, sprint summaries and recipes). Phase 2 only adds optional fields: Phase 1 data reads unchanged, and spaced-repetition cards are worked out from your history rather than stored. The first write of each day copies both to `data/backups/YYYY-MM-DD/` (the last 14 are kept). The folder is tracked in git on purpose, as a second backup. Settings → data exports everything as one JSON file and imports one back (merge, or replace with a backup first). If the app can't reach its local API, attempts wait in the browser and are saved when it comes back (the header shows "N unsynced").

## Add content

There are 325 practice units: 167 problems covering all of NeetCode 150, Blind 75 and Grind 75 (`content/_lists/` holds the lists as names and slugs; Library and Stats show your coverage of each), 38 algorithms (incl. Tarjan and Kosaraju SCC, bridges, A*, 0-1 BFS, Manacher, Z, LCA, Hierholzer), 26 patterns (incl. bitmask, digit, interval, tree and state-machine DP), 18 data structures, 52 Python idioms, 18 gotchas and 6 boilerplate units. Snippets are plain `.py` files under `content/` (one folder per category), each with a YAML comment header, region markers and its own tests. See `docs/CONTENT_FORMAT.md` and `docs/STYLE_GUIDE.md`, then run `pnpm validate`. New and edited files show up in the running app without a restart; a broken file is listed under "content problems".

With Claude Code, the `add-snippet`, `content-batch` and `validate-content` skills (`.claude/skills/`) do this end to end, including the typing test (`pnpm e2e:content`) that types every snippet with real key presses in all three editor presets.

## Develop

See `CLAUDE.md` for the repo map, rules and commands (`pnpm check` runs types, lint, unit tests, the content validator and the E2E suite). Design notes: `docs/ARCHITECTURE.md`; decisions: `docs/DECISIONS.md`; the specs: `docs/PLAN.md` and `docs/PLAN_PHASE2.md`; build log: `docs/BUILD_LOG.md`.

## Credits and licence

Forked from [Monkeytype](https://github.com/monkeytypegame/monkeytype) by Miodec and contributors. The theme palettes, fonts and sounds come from Monkeytype; the app itself is new. Licensed under GPL-3.0, like Monkeytype (see `LICENSE`).
