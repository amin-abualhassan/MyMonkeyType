# MyMonkeyType

Personal, local-only trainer for typing and recalling Python code for coding interviews. Hard fork of Monkeytype (GPL-3.0): only its themes, fonts and sounds were kept. Spec of record: `docs/PLAN.md` (Phase 2: `docs/PLAN_PHASE2.md`; Phase 2.5 drills and the question track: the build prompts summarised in `docs/BUILD_LOG.md`, source sheet `docs/sources/python-syntax-drills.md`; question format: `docs/QUESTION_FORMAT.md`). Build state: `docs/BUILD_LOG.md`. Decisions: `docs/DECISIONS.md`.

## Repo map

- `app/`: React + Vite app (Vite root). `app/vite.config.ts`, Vite plugins in `app/plugins/` (data API, content index).
  - `src/engine/` pure typing logic (no React, no Monaco). `src/editor/` Monaco integration. `src/content/` snippet index + filters. `src/practice/`, `src/presets/`, `src/theme/`, `src/ui/`, `src/data/`, `src/assets/`.
- `content/`: the snippets, one `.py` per snippet (format: `docs/CONTENT_FORMAT.md`, style: `docs/STYLE_GUIDE.md`, vocabulary: `content/_vocab.yaml`). Folder = category. `content/decks/*.yaml` = file-based practice presets. `content/questions/` = the question track: one concept per `.yaml` with several questions, every one proved by the shared grader (`tools/grader/grader.py`); the old syntax drills live there now (`content/questions/_migration.yaml` maps their ids). `content/_inbox/misses.md` = "my misses" noted in the app.
- `data/`: user data (`history.jsonl`, `user.json`, `backups/`). Tracked in git on purpose. Tests never write here.
- `tools/`: `validate_snippets.py` (snippets and concept files), `questions.py`, `grader/` (the one grader, the runner worker, proofs, mutants), `run_python.mjs`, `dev_isolated.mjs`, `blocked-words.ts`, `import_monkeytype_assets.ts`.
- `e2e/`: Playwright tests + keystroke planner. `tests/`: repo-level unit tests (path guard).

## Commands

- `pnpm dev` app on http://localhost:4545 (or `start.cmd`)
- `pnpm test` Vitest unit + property tests
- `pnpm validate` Python snippet validator (needs Python 3.11+)
- `pnpm e2e` Playwright (own server on :4546, scratch data in `e2e/.tmp/`)
- `pnpm e2e:content` every snippet typed through the planner × 3 editor presets, plus one strict wrong-key run and one prefill-off run per snippet (slow)
- `pnpm e2e:content:extended` Phase 2 runs per snippet: gap mode, chunk (6+ lines), cloze at medium density, and the new fade styles for 25% of units (slow; split from `e2e:content` at 40 minutes)
- `node tools/run_python.mjs tools/mutation_check.py` mutation spot-check of 20 random problems added since `main`
- `pnpm e2e:questions` every question through the real `/api/answer`: standard answers pass, wrong options fail with their why, a mutant fails
- `node tools/run_python.mjs tools/mutation_check_questions.py` mutation spot-check of 50 random code-graded questions (`--all`, `--file`)
- `node tools/dev_isolated.mjs <port> <data-dir>` the app on a scratch data folder (browser checks)
- `pnpm e2e:gif` records the smooth-typing GIF (`e2e/screenshots/smooth-typing.gif`, needs ffmpeg) for review
- `pnpm e2e:screens` screenshots every page × both looks × three themes into `test-results/screens/` for review (fails on console errors)
- `pnpm typecheck`, `pnpm lint` (ESLint + Prettier check), `pnpm format`
- `pnpm check` = typecheck, lint, test, validate, e2e (stops at first failure)
- `node tools/run_python.mjs tools/drill_mutation_check.py` mutation spot-check of 30 random drills (`--all` for every drill)
- Tell Claude Code **`/process-misses`** to turn the user's noted misses (`content/_inbox/misses.md`) into question files in `content/questions/my-misses/`

## Rules

- **No ad-blocker words in any path, file name, folder or route**: `ads`, `advert`, `analytics`, `track`, `telemetry`, `sentry`, `beacon`, `pixel`, `banner` (and `tracking`, `banners`…). The user's ad blocker blanked the original Monkeytype by blocking `/ads/`. `tests/path-guard.test.ts` enforces it; its allowlist stays empty unless a real-Chrome check proves an exception safe.
- Fully offline at runtime: no CDN, remote fonts, analytics or external requests. Monaco and its worker are bundled locally.
- Content: every snippet has tests in the file and must pass `pnpm validate`; every question is proved by the validator (`docs/QUESTION_FORMAT.md`, skill `add-question`). Prompts are in our own words, never copied from LeetCode/NeetCode.
- TypeScript strict; no `any` without a comment saying why. Small modules.
- Windows: POSIX paths in URLs and imports, `path` utilities for file paths. Content files stay LF.
- Never weaken a test to make it pass.

## Definition of done (any change)

1. `pnpm check` green (and `pnpm e2e:content` + `pnpm e2e:content:extended` when the engine, editor or content changed; `pnpm e2e:questions` when questions or the grader changed).
2. UI change: Playwright screenshots reviewed, and a check in the user's real Chrome (Claude in Chrome) with extensions on.
3. `docs/BUILD_LOG.md` / `docs/DECISIONS.md` updated when relevant; conventional commit (`feat(engine): …`).
