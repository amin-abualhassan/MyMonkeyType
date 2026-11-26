# Build log

Resumable state for the Phase 1 build. **Resuming? Read this file, `docs/DECISIONS.md` and `docs/PLAN.md` first.**

- Fork point: `63ea5370b7bb155633fd22f26975887afa4165c7` (monkeytypegame/monkeytype master, shallow clone)
- Branch: `trainer`. Remotes: `origin` = github.com/amin-abualhassan/MyMonkeyType (private), `upstream-archive` = monkeytype.
- Python: 3.13.6 via `py -3` (also 3.11, 3.12 installed). Node 24.19.0, pnpm 11.21.0.

## Status

| M | Status | Notes |
|---|---|---|
| M0 reset + scaffold | done | see below |
| M1 content pipeline | next | |
| M2 typing engine | – | |
| M3 persistence | – | |
| M4 practice | – | |
| M5 appearance | – | |
| M6 library + stats | – | |
| M7 content | – | |
| M8 acceptance | – | |

## M0 (done)

- Old servers on :3000/:3001 (both `vite dev` from this repo's `frontend/`) stopped.
- Asset counts (`tools/import_monkeytype_assets.ts`): **187 palettes**, 52 extra theme CSS files (all palettes flagged `hasCss` have one), **42 fonts** (16 monospace), **20 click sound sets / 148 files**, **4 error sets / 5 files**.
- Caret reference (from `frontend/src/styles/caret.scss`, for M5): line `0.1em × 1.2em`; block `0.5em` wide, behind text; outline `0.5em` with `0.05em` border, no blink; underline `0.5em × 0.1em`; blink = 1 s `caretFlashSmooth` (opacity 0 → 1 → 0).
- Removed Monkeytype app + tooling per prompt; leftovers listed in DECISIONS #8.
- Scaffold: React 19.3, React Router 8.5, Zustand 5.1, monaco-editor 0.58, zod 4.6, yaml 2.9, Vite 8.3, Tailwind 4.3, Vitest 5.1, fast-check 4.11, Playwright 1.65 (installed Chrome), ESLint 10 + typescript-eslint 8.74, Prettier 3.10, TypeScript 6.0.3.
- `start.cmd`/`start.ps1` tested in PowerShell: first run installs, creates desktop shortcut, starts :4545 and opens browser; second run detects health and exits in 0.4 s.
- Real Chrome (Claude in Chrome, user's extensions on): app renders in serika_dark, no console errors, no failed resources.
- Tests: 15 unit (path guard + palettes), 2 E2E.

## Key paths

- App: `app/` (Vite root), `app/vite.config.ts`, plugins in `app/plugins/`.
- Assets: `app/src/theme/palettes.json`, `app/src/theme/extra/` (+ `manifest.json`), `app/src/assets/fonts/` (+ manifest), `app/src/assets/sounds/` (+ manifest).
- Blocked-word matcher: `tools/blocked-words.ts`; path guard: `tests/path-guard.test.ts`.
- E2E config: `playwright.config.ts` (port 4546, scratch data `e2e/.tmp/data`).

## Open issues

- (none)
