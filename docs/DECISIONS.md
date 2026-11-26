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
20. **History unshallowed before the first push** (`git fetch --unshallow upstream-archive`, ~176 MB, 13,752 commits). *Alt:* re-root at the fork commit. *Why:* GitHub rejects pushes from a shallow boundary; the spec says history is kept.

## M1

21. **`title`, `prompt` and `notes` are raw folded text, not YAML.** *Why:* the spec's own example (`notes: … if d > dist[u]: continue`) is invalid YAML; free text must allow colons. A fully double-quoted value is read as a JSON string. All other keys are YAML.
22. **Both parsers use YAML 1.1** (JS `yaml` with `version: "1.1"`, PyYAML). *Why:* identical scalar typing in both.
23. **Markers may be indented.** *Why:* `ruff format` re-indents comments inside blocks (e.g. `# @type-start` inside a method), and files must be ruff-clean.
24. **Prefill and typed region are dedented jointly** by their common indentation; a typed region without prefill is dedented on its own. *Why:* a method body keeps its indentation relative to the prefilled signature.
25. **`kind` must match the category folder; problems require `prompt` and `leetcode`; unknown header keys are errors.** *Why:* folder = category per spec; catches typos.
26. **Validator extras:** at least 3 `assert`s per file (the M7 quality bar, enforced for all); `# why:` is the only allowed comment form in typed regions; prompts ≤ 400 chars plus a list of copied-phrasing tells. Test timeout 10 s, overridable with `MMT_VALIDATE_TIMEOUT` (validator tests use 3 s).
27. **Derived fields:** `chars` = code points of the target incl. newlines; `effectiveChars` = `chars` minus leading indentation (newlines count: they are Enter presses); `hash` = SHA-256 of `prefill + "\0" + target`.
28. **Live updates use a custom HMR event** (`mmt:content`, whole index) plus invalidating `virtual:snippets`. *Alt:* full reload. *Why:* a reload would kill an attempt in progress.
29. **Repo-wide problems (duplicate ids, dangling `variant_of`/`related`) drop the file from the index**, matching the validator failing.
30. **Validator compiles with `compile()`**, not `py_compile` (which refuses `cfile=os.devnull` on Windows), and auto-installs PyYAML as well as ruff.
31. **E2E runs against a scratch copy of content** (`e2e/prepare.mjs` → `e2e/.tmp/content`, `MMT_CONTENT_DIR`). *Why:* live-reload tests edit files.
32. **M1 ships a minimal Library list** (titles, testids) so live reload is testable; the real Library is M6. The content-problems panel is global (in the layout) and dismissible until the problem set changes.

## M2

33. **Pending closers may match a later target line**, not only "later on that line" (§4.2 rule 3). *Why:* typing `foo(` at a line end makes the editor insert `)` although the target closes it lines below; the literal rule would reject the `(`.
34. **Text after the cursor that is a correct continuation counts as on track** (the whole document is still a prefix). *Why:* fixing a typo mid-line in free mode must count as a correct keystroke. When the text after the cursor is only closers, they are *pending*, and the attempt is not complete until they are typed over (§4.2).
35. **`else`/`elif`/`except`/`finally` lines may be typed one indent level (tabSize) too deep while the editor dedents them**, when the preset auto-dedents. *Why:* that is how you type them in VS Code.
36. **Python rules = VS Code built-in configuration + the VS Code Python extension's onEnter rules, plus two additions:** outdent after `return`/`raise <value>` (only at the line end and not after an open bracket, avoiding vscode-python issue #10583), and dedent of `else:` and friends when the `:` is typed. Neither source has `indentationRules` or a `wordPattern`; Monaco's default word pattern is used. *Why:* the spec asks for both dedents; VS Code users get them from Pylance's on-type formatting.
37. **Monaco auto-indent level "advanced", never "full".** *Why:* at "full", Monaco's indentation rules take over Enter and the outdent onEnter rules stop applying (found by the harness tests).
38. **The `else:` dedent runs synchronously in `onDidType`**, not through Monaco's format-on-type. *Why:* format-on-type is async and cancelled by the next keystroke, so a quick Enter would leave the line indented (and strict mode would reject the Enter).
39. **Monaco models forced to LF.** *Why:* Monaco defaults to CRLF on Windows; Enter inserted `\r\n`.
40. **`forceTokenization` up to the cursor after every change.** *Why:* Monaco skips onEnter rules and auto-closing on lines its background tokenizer hasn't reached (`isCheapToTokenize`), so the first Enter after a change behaved like a plain editor. (`model.tokenization` is runtime-only, not in the public typings.)
41. **Ghost layer: option 1 (underlay editor)**, by the spike evidence in ARCHITECTURE.md. The option 2 prototype was deleted. The overlay's scroll range comes from `scrollBeyondLastLine` (both editors) instead of a padding view zone, which displaced lines under Monaco's scroll-to-cursor.
42. **Auto-inserted closers waiting after the cursor are invisible**, and bracket-match boxes are hidden while one waits. *Why:* the ghost already shows where they belong; a visible `)` would sit on top of a ghost character.
43. **After a prefill the editor starts on a new line already indented like the first target line.** *Why:* indentation is free (whitespace is pending), and this is where VS Code's Enter would put you.
44. **Fade level 2 keeps `except`, `finally`, `async` forms and decorators** in the outline besides the listed headers. *Why:* they are control-flow / definition headers too.
45. **Error counting:** strict = every rejected content keystroke; free = every content keystroke that leaves the document off track. Accuracy = correct content keystrokes / content keystrokes. Overtyping that Monaco implements as a cursor move isn't counted as a keystroke.
46. **Editor presets:** LeetCode = VS Code behaviour without suggestions; VS Code = plus word-based suggestions (Enter never accepts one), bracket-pair colours and indent guides; Plain = no auto-indent, no auto-close. All three strict by default.
47. **Monaco is imported through its package `exports` paths** (`monaco-editor/editor/editor.api.js`), not `monaco-editor/esm/vs/...` (0.58 maps `./*` to `./esm/vs/*`). Its main-thread graph contains `vs/platform/telemetry/...`, but Vite pre-bundles it into `.vite/deps` chunks, so no such URL is ever requested; the e2e request check (including the worker) proves it.
48. **Rule tests run against real Monaco in a dev-only page** (`/harness.html`, `src/dev/harness.ts`): Monaco needs a browser, and the pure rule matching is unit-tested separately.
49. **E2E typing uses real key presses** (Playwright `keyboard`), checked after every line. 21 sample runs take ~25 s, fast enough not to need a faster in-page driver.

## M3

50. **Attempt records are flat** (metrics at the top level, `v: 1`), one JSON line each; error/hesitation/hint positions are target line/col. *Why:* easy to filter and for Claude to read later (Phase 3 weakness reports).
51. **history.jsonl is append-only with id de-duplication** (the server keeps the set of stored ids), so re-sending a queued attempt whose response was lost is harmless. Unreadable lines are skipped and counted, never fatal.
52. **Backups:** before the first write of each local day, `history.jsonl` and `user.json` are copied to `data/backups/YYYY-MM-DD/`; the newest 14 are kept; other folders in `backups/` are left alone.
53. **Offline fallback:** a failed POST puts the attempt in IndexedDB (`mmt-offline`), the header shows "N unsynced", and the queue is flushed at start, every 10 s, on focus and on `online`. user.json changes are retried the same way (kept in memory, marked dirty).
54. **Mastery counts only completed attempts** (besides ≥ 95% and no hints): a free-mode submission with mistakes never masters a level. A failed attempt at a higher fade level also counts against lower levels (the rule is "the last 2 attempts at level L or higher").
55. **Weakness score** = 0.35 × mastery gap + 0.3 × recent-accuracy gap (≤ 80% = full) + 0.15 × hesitations (≥ 5 per 100 chars = full) + 0.2 × staleness (≥ 30 days = full); never practised = 0.6. *Why:* transparent and testable; weights are constants in `practice/weakness.ts`.
56. **Trend** = least-squares slope of the last 5 completed attempts' CPM, relative to their mean; ±3% per attempt is the threshold; fewer than 3 attempts → none.
57. **Accuracy is shown floored** (99.6% → "99%"), like Monkeytype, so any mistake shows below 100%.
58. **Fade defaults to auto** (`fade=auto` in the URL; mastered + 1), and no attempt starts before history has loaded. "Again" keeps the attempt's fade; "again at fade N+1" raises it; "next" goes to the next snippet in curriculum order, skipping hidden ones (M4 sessions take over).
59. **The heatmap shows the typed region** with a ⏎ cell per line (errors at a line end, e.g. an early Enter, land there); an error outranks a hesitation on the same cell.

## M4

60. **The practice setup lives in the URL**, with short readable keys (`kind=algorithm,-problem&topic=graph&lines=2-10&sort=weakest&size=20m`), defaults left out (an empty query is the default setup). *Why:* every setup is a bookmark, shareable and diffable; the drawer, preset bar and preview all read the same source. Decks use the same keys.
61. **Chips are tri-state** (click: ignore → include → exclude → ignore) with an any/all switch on multi-valued fields; an excluded value always wins. Ranges are never negative in the URL (`-5` means "up to 5").
62. **Hidden snippets are left out everywhere** unless the filter asks for them (`hidden=yes` only hidden, `hidden=any` include them) or they are picked by id. The select's options read "leave out / only hidden / include hidden" (an E2E test found two options both labelled "any").
63. **"Last practised more than N days ago" lets never-practised snippets through** (they are older than any date); "after"/"before" dates need a history.
64. **Every sort breaks ties by curriculum order; random sorts are seeded** (`seed` in the URL, "reshuffle" picks a new one), so a URL reproduces the exact session. Weighted random = Efraimidis–Spirakis keys with weight = weakness + 0.05. Picked snippets (`ids`) follow the sort too, not the pick order.
65. **Sessions:** a timed session queues every match and ends at the first "next" after time is up (pauses don't count); "repeat until X%" stops after 10 attempts at most (`MAX_REPEATS`); a single-snippet run finishes with "done", a longer one with the session summary.
66. **Presets:** one store in `user.json` for three kinds. Built-ins (editor: LeetCode, VS Code, Plain; appearance: Monkeytype, VS Code; practice: the quick picks) and file decks are read-only: duplicate to change. Names are unique per kind ignoring case (rename refuses a taken name; save-as and import add " (2)"); ids are `my-<slug>` and never change on rename. Export is JSON tagged `{mymonkeytype: "preset", v, kind}`; import validates the data with the kind's schema.
67. **Quick picks are built-in practice presets**, "Continue last session" being special (it resumes the saved run, or starts the default setup when there is none).
68. **A run becomes the "last session" only once it moves** (an attempt, a skip, the end), not when it starts. *Why:* the practice page starts a run on every load, which replaced the session you wanted to continue (found by the quick-pick E2E test). The setup practised last is kept separately (`settings.lastSetup`) for saving practice presets in Settings.
69. **Shortcuts:** rebindable in Settings; a binding is refused if the editor needs the key (Tab, Enter, Backspace, Ctrl+Z/Y/A/C/V/X…), if it would type a character (printable keys need Ctrl or Alt), or if another action has it. Escape closes the palette or drawer first, then pauses; inside text fields only the palette and Escape act. A field that handles Escape itself stops it there (the drawer and palette used to open the pause menu behind them).
70. **The command palette restarts the current snippet** after a command that changes the session (mode, fade, prefill, notes, prompt panel), so the change shows at once.
71. **`look=` (session appearance preset) is stored and round-trips now; applying appearance presets is M5.**
72. **M4 E2E fixtures:** four test-only snippets and a deck in `e2e/fixtures/content` (copied into the e2e scratch content only) with a history seeded through `POST /api/attempts`, so every filter and sort has an answer worked out by hand (table in `e2e/practice-helpers.ts`). Each test resets `user.json` through `PUT /api/user`.

## M5

73. **Appearance changes apply and save at once** (`settings.appearance` in user.json); appearance presets are snapshots you switch to (copied in) or save from it. Editor behaviour keeps "preset + draft, save on purpose". *Why:* looks are tweaked by eye, like Monkeytype's settings; behaviour changes alter how typing is checked, so they stay deliberate.
74. **VS Code themes are palettes too** (`vscode_dark_plus`, `vscode_light_plus`, `vscode_monokai`, `vscode_high_contrast`), so every part of the app themes the same way, plus their own token colours. "VS Code" syntax colours on a Monkeytype palette use Dark+ or Light+ tokens by background luminance.
75. **Monkeytype's extra theme CSS is not applied.** The 52 files style Monkeytype's own markup (nav items, buttons, its test area), which this app doesn't have; they stay in `app/src/theme/extra/` for reference.
76. **Sounds play through Web Audio** (each file decoded once; a random file of the set per key, like Monkeytype). The editor behaviour's "error sound" switch decides *whether* mistakes make a sound, the appearance decides *which*; defaults: clicks off, error sound "damage" (error1).
77. **Focus mode fades the header and preset bar** (opacity only, they stay clickable) from the first key of an attempt; any mouse move or the end of the attempt brings them back.
78. **Setting a default appearance preset also switches to it.**
79. **Random theme**: "new theme for every snippet" (any, or a favourite) changes the theme at each new step of a run; it never repeats the current theme and falls back to all themes when no other favourite exists.
80. **A session's `look=` and theme previews (picker hover, palette selection) are never saved**; `look=` applies on the practice page only.
81. **URL appearance overrides (`font`, `fs`, `ln`, `lig`, `shape`) are optional**: the saved look applies unless the URL sets one (the ghost-alignment tests use them).
82. **VS Code look:** full width, compact header, a status bar (editor preset, mistake mode, fade, live stats) in the theme's accent colour; line numbers, font and size come from the VS Code appearance preset (Cascadia Mono 14 px), so switching layout alone keeps your font.
83. **"Show the shape of hidden code" is an appearance option** (optional field, absent = off), so presets saved before it still validate.

## M5 feel (§6.5, added by the addendum of 2026-11-26)

84. **Build-prompt addendum:** §6.5 "Feel and smoothness" was added to docs/PLAN.md (placed right before §6.3, as asked), the §10 "Performance" row was replaced by "Performance and smoothness", M5 became "Appearance and feel (§6.2, §6.5)" (done only with the smoothness tests passing and a reviewed GIF at `e2e/screenshots/smooth-typing.gif`), and M8's Chrome check now records a GIF of a strict-mode run in the Monkeytype look. M5 had already been committed (def866119), so the feel work was done on top of it before continuing M6.
85. **Smooth caret = Monaco's own caret, retimed:** `cursorSmoothCaretAnimation` is a CSS transition; it now runs at Monkeytype's speeds (fast 85 ms, medium 100 ms, slow 150 ms; off) with ease-out, on top/left/width/height. *Why not our own caret element:* Monaco already positions the caret for every style (line, block, outline, underline), so one transition animates all of them alike, and the tests show it never jumps (3+ frames per move, no frame covers more than 3/4 of the way). On by default in both built-in looks. Old saved looks with `smoothCaret: true/false` load as fast/off.
86. **Blinking is ours:** Monaco's blinking is "solid"; Monkeytype's smooth blink (1 s, `caretFlashSmooth`) runs only after 1 s without a key.
87. **Scrolling:** the editor you type in scrolls smoothly. In the Monkeytype look the session keeps the typing line at `scrollAnchor` (default 33% down, adjustable in Settings) with smooth `setScrollTop` after every change, clamped to the whole snippet's height, so a snippet that fits never scrolls. The VS Code look keeps Monaco's reveal-when-off-screen. The ghost follows each scroll event immediately; tests sample both editors every frame and require identical positions.
88. **No React while typing:** live stats read the session every 100 ms inside an animation frame and write into fixed-width spans; the run progress writes its own text (timed sessions only tick once a second); the typing view no longer subscribes to per-key state. A dev-only `<Profiler>` counts React commits: 0 while typing.
89. **How the budgets are measured:** keystroke to painted frame = `keydown.timeStamp` to a task queued right after the next frame's rendering (rAF, then MessageChannel); long tasks from the Long Tasks API and a CDP trace (RunTask > 50 ms on CrRendererMain); dropped frames from rAF intervals; the run types a key every 75 ms on a fixed schedule (160 WPM) so Playwright's per-key overhead can't slow it below 120 WPM.
90. **Layout shift is counted outside the editor.** Monaco moves its caret by animating top/left and emulates scrolling by moving its lines layer; Chrome reports both as layout shifts although they are the intended motion. Any other shift fails the test; strict rejections are also checked by the boxes of the header, preset bar, live stats row and editor.
91. **No scrollbars in the Monkeytype look** (the GIF review showed Monaco's scrollbar flashing in on every glide). The VS Code look keeps them.
92. **Next snippet:** each attempt fades in over 120 ms (opacity only); the next editor is ready in about 20 ms, so no extra warm-up was needed beyond preloaded Monaco, fonts (remeasured only if one finished loading late) and pre-decoded sounds.
93. **The GIF:** `pnpm e2e:gif` (a Playwright "media" project, not part of `pnpm check`) records a CDP screencast with real frame times, encodes it with ffmpeg (must be on PATH) and checks per-frame brightness for flicker; it also writes stills and a 12-frame contact sheet to `e2e/.tmp/gif/` for review.

## M6

94. **Stats are computed in memory from the history** (`practice/overview.ts`, local calendar days). The range (30 days, 90 days, all) is in the URL and applies to totals, the over-time charts and missed characters; the calendar always shows 26 weeks; mastery, weakest snippets and recent attempts use the whole history.
95. **Charts are small hand-written SVG in the theme's colours only:** one series in `main`, magnitude as `main` mixed toward the background (one hue), "nothing" in a neutral grey, mistakes in `error`, text in text colours. One axis per chart (speed and accuracy are two charts), hover tooltips, and a table view on every chart.
96. **The library shares the practice filters and URL codec** (a filtered library is a bookmark); column sorting is `col`/`dir` in the URL, ties in curriculum order; "practise selection" starts `ids=…&size=all`. Hidden snippets are left out here too (§5.1), with a "N hidden: show them" shortcut.
97. **Code in the library preview is highlighted with the look's own Monaco rules** (`tokenStyle`), because Monaco only injects its token CSS once an editor exists. Python is registered and its tokenizer awaited first (Monaco creates it lazily).
98. **Data export/import:** one JSON bundle (`mymonkeytype-data`) with user.json and the whole history. Merge = new attempt ids added, stars/flags/hidden united, presets you don't have added, your settings kept. Replace needs a confirmation and copies the current files to `data/backups/import-<time>/` (never pruned). The server validates every record before writing anything.
99. **The page background follows the theme on `<html>` too.** The first paint is serika dark (inline style), which showed below the first screen of long pages in light themes (found in the screenshot review).
100. **The filter controls are one component** (`FilterSections`) used by the setup drawer and the library.

## M7

101. **Content was written by 7 parallel subagents, one per folder** (problems split in two), each following `.claude/skills/add-snippet/SKILL.md` and validating only its own files; none edited `_vocab.yaml` (parallel edits would clobber it) and none ran Playwright (one server on 4546). The typing test, cross-links between batches and spot reviews were done centrally afterwards. The three content skills (`add-snippet`, `content-batch`, `validate-content`) are in `.claude/skills/`.
102. **More than the target where a category needed it:** 128 units against ~106 (python 31, gotchas 10, boilerplate 6, data structures 15, algorithms 27, patterns 19, problems 20), because splitting a few idioms and algorithms (e.g. the three iterative traversals) kept each typed region short.
103. **No folder or id contains a blocked word even as part of a word:** the patterns agent's `patterns/backtracking/` became `patterns/combinatorics/` (ids `pattern.combinatorics.*`). The path guard only matches whole words; the vocabulary term `backtracking` stays (it is the technique's name).
104. **Canonical over clever:** the one "clever" idiom a writer flagged (a walrus "witness" inside `any()`) was replaced with `next((x for x in nums if x < 0), None)`, the standard first-match form.
105. **Problems return what LeetCode accepts:** e.g. MedianFinder and Median of Two Sorted Arrays return an `int` for odd counts under a `-> float` signature (LeetCode's own convention); sources (`neetcode-150`, `blind-75`, `grind-75`) are per the writers' lists and may be refined later.
106. **The setup drawer keeps a same-frame local copy of the setup.** The URL stays the source of truth, but React Router applies URL changes as a low-priority transition; with 128 snippets a ticked box showed its old state for a moment (two E2E tests caught it once the content landed). Any URL change from elsewhere replaces the local copy.
107. **While the drawer is open, the attempt behind it keeps its settings;** changes apply on close or "start". Otherwise every toggle rebuilt the editor under the drawer.
