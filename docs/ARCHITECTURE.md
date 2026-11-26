# Architecture

Skeleton; filled in as milestones land. The spec is `docs/PLAN.md`.

## Runtime

- One Vite dev server (`pnpm dev`, port 4545, `strictPort`) serves the React app from `app/` and a small local API from `app/plugins/data-plugin.ts` under `/api/`. No other servers, no network at runtime.
- Env vars read by `app/vite.config.ts`: `MMT_PORT` (default 4545), `MMT_DATA_DIR` (default `data/`), `MMT_OPEN=1` (open the browser on start; set by `start.ps1`).

## Layers

| Folder | Role | Rules |
|---|---|---|
| `app/src/engine/` | pure typing logic: `evaluate()`, fade masks, metrics | no React, no Monaco (ESLint-enforced) |
| `app/src/editor/` | Monaco integration | (M2) |
| `app/src/content/` | snippet types, index, filter/sort | (M1, M4) |
| `app/src/practice/` | sessions, results, mastery | (M3, M4) |
| `app/src/presets/` | editor / appearance / practice presets | (M4) |
| `app/src/theme/` | palettes → CSS variables (`palette.ts`), Monaco themes (M5) | |
| `app/src/ui/` | pages, layout, routes | routes listed in `ui/routes.ts` |
| `app/src/data/` | API client, `api-paths.ts` | |
| `app/plugins/` | Vite plugins (node side): data API, content index (M1) | |

## Theming

`palettes.json` holds the 187 Monkeytype palettes. `applyPalette()` writes them as CSS variables (`--bg`, `--main`, `--sub-alt`, …) on `<html>`; Tailwind v4 maps them to utilities (`bg-bg`, `text-main`, …) via `@theme inline` in `app/src/index.css`. `index.css` also hard-codes serika_dark so the first paint is themed.

## Guards

- `tools/blocked-words.ts`: ad-blocker word matcher, used by `tests/path-guard.test.ts` (file paths, routes, API paths) and `e2e/smoke.spec.ts` (every request the page makes).
