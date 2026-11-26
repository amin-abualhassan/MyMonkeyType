---
name: content-batch
description: Generate a batch of MyMonkeyType snippets for one or more categories with parallel subagents, then validate them all. Use when asked for N new snippets, a category's worth of content, or the next content phase.
---

# Content batch

## 1. Plan

- Count what exists: `node tools/run_python.mjs tools/validate_snippets.py --dump`
  (or the library page). Targets per category are in `docs/PLAN.md` §3.6.
- Split the work by category (folder). One subagent per category, or per
  ~10 problems; never two subagents in the same folder.
- Before starting, add any vocabulary terms the batch will need to
  `content/_vocab.yaml` yourself: subagents must not edit it (parallel edits
  clobber each other).

## 2. Brief each subagent (self-contained)

Each brief says:
- the folder, the id prefix, and the exact list of snippets to write (with
  the must-include items from §3.6), plus the existing ids not to duplicate;
- "follow `.claude/skills/add-snippet/SKILL.md`" (it lists the docs to read);
- don't edit `content/_vocab.yaml`, docs, or anything outside its folder;
- validate each file with
  `node tools/run_python.mjs tools/validate_snippets.py <file>` until clean;
- don't run Playwright (`pnpm e2e*`): only one runner may use port 4546;
- report: files written, ids, anything it couldn't express with the
  vocabulary, anything it is unsure about.

Launch them in one message so they run in parallel.

## 3. Integrate

1. `pnpm validate` over everything; fix or send back.
2. `pnpm e2e:content` (the typing test over every snippet × 3 presets); fix
   per `.claude/skills/validate-content/SKILL.md`.
3. Spot-read a sample of files from each agent for correctness, canonical
   style and prompts in our own words.
4. `pnpm check`, update `docs/BUILD_LOG.md` (counts per category), commit
   `feat(content): …`.
