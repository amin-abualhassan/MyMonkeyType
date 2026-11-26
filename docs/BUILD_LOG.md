# Build log

Resumable state for the Phase 1 build. **Resuming? Read this file, `docs/DECISIONS.md` and `docs/PLAN.md` first.**

- Fork point: `63ea5370b7bb155633fd22f26975887afa4165c7` (monkeytypegame/monkeytype master, shallow clone)
- Branch: `trainer`. Remotes: `origin` = github.com/amin-abualhassan/MyMonkeyType (private), `upstream-archive` = monkeytype.
- Python: 3.13.6 via `py -3` (also 3.11, 3.12 installed). Node 24.19.0, pnpm 11.21.0.

## Status

| M | Status | Notes |
|---|---|---|
| M0 reset + scaffold | done | see below |
| M1 content pipeline | done | see below |
| M2 typing engine | next | |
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

## M1 (done)

- `content/_vocab.yaml` (kinds, folder→kind map, topics, patterns, structures, sources).
- Parser `app/src/content/parser.ts` (+ `types.ts`), indexer `app/src/content/indexer.ts`, `app/plugins/content-plugin.ts` (`virtual:snippets`, HMR event `mmt:content`), client store `app/src/content/store.ts`.
- `tools/validate_snippets.py`: full §3.4 checks; `--dump` for the cross-check; `--content-dir`.
- Samples (5 files, 7 units): `algorithms/graph/dijkstra.py`, `data-structures/min_stack.py` (prefill), `python/heapq_basics.py` (3 items), `gotchas/grid_aliasing.py`, `problems/trapping_rain_water.py` (prefill).
- Docs: `docs/CONTENT_FORMAT.md`, `docs/STYLE_GUIDE.md`.
- Tests: 48 unit (29 parser incl. 20 malformed fixtures, TS↔Python cross-check on all files + malformed error lines, 2 validator-behaviour tests covering 13 rules), 3 E2E (live reload: add, edit sample, broken file → problems panel, dismiss, delete, no page reload).
- Fixes found by tests: ruff ≥0.15 prints `--> path:line:col` instead of `Would reformat:` (validator now parses both); `body { transition }` made the first paint fade in from transparent (removed; inline first-paint background in `index.html`).

## Key paths

- App: `app/` (Vite root), `app/vite.config.ts`, plugins in `app/plugins/`.
- Assets: `app/src/theme/palettes.json`, `app/src/theme/extra/` (+ `manifest.json`), `app/src/assets/fonts/` (+ manifest), `app/src/assets/sounds/` (+ manifest).
- Blocked-word matcher: `tools/blocked-words.ts`; path guard: `tests/path-guard.test.ts`.
- E2E config: `playwright.config.ts` (port 4546; `e2e/prepare.mjs` makes scratch `e2e/.tmp/content` + `e2e/.tmp/data`).
- Content: parser `app/src/content/parser.ts` ⇄ `tools/validate_snippets.py` (keep in sync; `tests/content-crosscheck.test.ts`).

## Open issues

- (none)
