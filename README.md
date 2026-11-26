# MyMonkeyType

A personal, local-only trainer for typing and recalling Python code for coding interviews. You type into a real Monaco editor (the editor in VS Code, LeetCode and CoderPad) with the target code shown as ghost text, and can hide more and more of it as you master it.

## Run it

Double-click **`start.cmd`** (or the `MyMonkeyType` desktop shortcut it creates on first run). It checks Node 24+, pnpm and Python, installs dependencies when needed, starts the app and opens http://localhost:4545. If the app is already running it just opens the browser.

From a terminal:

```powershell
.\start.ps1
```

## Add content

Snippets are plain `.py` files under `content/` (one folder per category), each with a YAML comment header, region markers and tests. See `docs/CONTENT_FORMAT.md` and `docs/STYLE_GUIDE.md`, then run `pnpm validate`. New files show up in the running app without a restart.

## Develop

See `CLAUDE.md` for the repo map and commands (`pnpm check` runs everything).

## Credits and licence

Forked from [Monkeytype](https://github.com/monkeytypegame/monkeytype) by Miodec and contributors. The theme palettes, fonts and sounds come from Monkeytype; the app itself is new. Licensed under GPL-3.0, like Monkeytype (see `LICENSE`).
