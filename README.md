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

Default shortcuts: `Esc` pause/close, `Alt+R` restart, `Alt+N` next, `Ctrl+;` hint, `Ctrl+Enter` submit (free mode), `Alt+P` setup, `Alt+S` star, `Alt+F` flag. All can be rebound in Settings.

## Your data

Everything you do is saved in `data/`: `history.jsonl` (one line per attempt) and `user.json` (presets, settings, stars, flags, hidden). The first write of each day copies both to `data/backups/YYYY-MM-DD/` (the last 14 are kept). The folder is tracked in git on purpose, as a second backup. Settings → data exports everything as one JSON file and imports one back (merge, or replace with a backup first). If the app can't reach its local API, attempts wait in the browser and are saved when it comes back (the header shows "N unsynced").

## Add content

There are 128 practice units (Python idioms, gotchas, boilerplate, data structures, algorithms, patterns and 20 of the long or hard NeetCode 150 problems). Snippets are plain `.py` files under `content/` (one folder per category), each with a YAML comment header, region markers and its own tests. See `docs/CONTENT_FORMAT.md` and `docs/STYLE_GUIDE.md`, then run `pnpm validate`. New and edited files show up in the running app without a restart; a broken file is listed under "content problems".

With Claude Code, the `add-snippet`, `content-batch` and `validate-content` skills (`.claude/skills/`) do this end to end, including the typing test (`pnpm e2e:content`) that types every snippet with real key presses in all three editor presets.

## Develop

See `CLAUDE.md` for the repo map, rules and commands (`pnpm check` runs types, lint, unit tests, the content validator and the E2E suite). Design notes: `docs/ARCHITECTURE.md`; decisions: `docs/DECISIONS.md`; the spec: `docs/PLAN.md`.

## Credits and licence

Forked from [Monkeytype](https://github.com/monkeytypegame/monkeytype) by Miodec and contributors. The theme palettes, fonts and sounds come from Monkeytype; the app itself is new. Licensed under GPL-3.0, like Monkeytype (see `LICENSE`).
