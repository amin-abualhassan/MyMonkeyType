---
name: validate-content
description: Validate MyMonkeyType's snippets (Python validator plus the keystroke typing test) and fix what fails. Use after adding or editing anything under content/, or when pnpm validate / pnpm e2e:content fails.
---

# Validate content

1. `pnpm validate` (or `node tools/run_python.mjs tools/validate_snippets.py <files…>`
   for some files). It checks format, vocabulary, unique ids, regions, style
   (LF, no tabs, ruff format, no comments in typed regions) and runs each
   file's tests in its own process.
   - Formatting: `py -3 -m ruff format <file>`.
   - A vocabulary error: use an existing term from `content/_vocab.yaml`, or
     add the term there first (one editor at a time).
   - A failing test: fix the code or the test's expectation, whichever is
     wrong. Never delete or loosen a meaningful assert.
2. `pnpm e2e:content` types every snippet through the keystroke planner
   (`e2e/planner.ts`) in the LeetCode, VS Code and Plain presets. A failure
   names the snippet, the line and a diff of the document.
   - Usually the code has a form the editor auto-completes differently from
     how it is written (a bracket or quote that auto-closes, an `else` that
     dedents). Prefer rewriting the line in the standard form; if the
     planner is wrong about the editor, fix the planner and add a case to
     `e2e/typing-behaviour.spec.ts`.
   - One run at a time (it serves on port 4546).
3. `pnpm test` includes the cross-check that the TypeScript parser and the
   Python validator read every file the same way.
4. When it is all green, note the counts in `docs/BUILD_LOG.md`.
