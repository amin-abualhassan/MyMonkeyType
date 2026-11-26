# Decisions

Choices made during the build where the spec (`docs/PLAN.md`) left room. Each: decision, alternatives, reason. Newest last.

## M0

1. **Asset extraction reads from git, not the working tree.** `tools/import_monkeytype_assets.ts` uses `git show 63ea537:<path>`. *Alt:* read `frontend/` on disk. *Why:* stays reproducible after `frontend/` is deleted (the commit is in this repo's history).
2. **Monospace flag is a hard-coded list of 16 families.** *Alt:* detect from font metrics. *Why:* Monkeytype's font config has no such flag; metrics parsing is overkill. Two config keys are renamed to real family names (`CommitMono` → `Commit Mono`, `0x Proto` → `0xProto`).
3. **All 42 fonts are copied**, manifest marks 16 as monospace. *Alt:* copy only monospace. *Why:* the prompt says copy `*.woff2`; the picker shows only monospace. 4.4 MB.
4. **TypeScript 6.0.3, not 7.** *Why:* `typescript-eslint` 8.74 supports `<6.1`.
5. **Playwright runs the installed Chrome (`channel: "chrome"`).** *Alt:* `playwright install chromium` (build 1255, ~150 MB; only 1248 is cached). *Why:* slow network here (20–40 KiB/s seen on npm); real Chrome is also closer to the user's browser.
6. **E2E uses its own dev server on port 4546 with `MMT_DATA_DIR=e2e/.tmp/data`.** *Alt:* reuse :4545. *Why:* tests must never write to the user's real `data/`, and must not collide with the user's running app.
7. **A minimal `pnpm-workspace.yaml` exists** (only `allowBuilds: esbuild`). *Why:* pnpm 11 fails `install` on ignored build scripts; settings live in that file. It declares no workspace packages.
8. **Leftovers not on the removal list were left alone:** `.husky/`, `.oxfmtrc.json`, `.oxfmtrc-editor.json`, `.oxlintrc.json`, `.fallowrc.json`, `.dockerignore`, `.editorconfig`, `.nvmrc`, `.prettierrc.json` (reused as the Prettier config), `.claude/skills/commit.md`, `.claude/skills/review.md`. `git config --unset core.hooksPath` makes `.husky/` inert (its pre-commit runs `npm run pre-commit`, which no longer exists). Suggest deleting them; listed as a question in the final report.
9. **`.claude/hooks/format-and-lint.sh` rewritten** to Prettier + ESLint via `node_modules/.bin`. *Why:* the old hook ran `npx oxfmt`/`oxlint`, which are gone and would be downloaded on every edit.
10. **ESLint `no-non-null-assertion` is off.** *Why:* with `noUncheckedIndexedAccess`, regex groups after a successful match need `m[1]!`; guards per group add noise.
11. **Blocked-word matcher is stricter than the spec list:** stems plus common suffixes (`tracking`, `trackers`, `banners`, `pixels`, `advertising`…). `trackday` (a theme) stays allowed. Shared by the path-guard unit test and the E2E request check (`tools/blocked-words.ts`).
12. **`*.cmd` files are CRLF** (`.gitattributes` exception to `eol=lf`). *Why:* cmd.exe mis-parses LF-only batch files in some cases.
13. **Node check is "24 or newer"**, not exactly 24. *Why:* `winget install OpenJS.NodeJS.LTS` may install a newer LTS; nothing here needs exactly 24.
14. **First push waits for the commit that deletes `.github/`.** *Why:* pushing Monkeytype's workflows to the new repo would run its CI.
15. **React Router 8** (current major) in data-router mode (`createBrowserRouter`).
16. **The browser is opened by Vite (`server.open`, enabled by `MMT_OPEN=1` from `start.ps1`)** once it is listening. *Alt:* a PowerShell job polling `/api/health`. *Why:* simpler, no background job; `/api/health` is still used to detect an already-running instance.
17. **`start.ps1` installs with `--frozen-lockfile`** and long fetch timeouts. *Why:* never rewrite the lockfile on the user's machine; slow network.
18. **Prettier ignores `*.md`.** *Why:* keeps `docs/PLAN.md` verbatim and docs as written.
19. **Playwright runs with `workers: 1`.** *Why:* one dev server, shared scratch data dir; determinism over speed.
