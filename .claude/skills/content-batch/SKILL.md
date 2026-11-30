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

### Phase 2 additions (P2-7)

- Problem lists live in `content/_lists/{neetcode-150,blind-75,grind-75}.yaml`
  (names and slugs only). Give each subagent its exact slugs and LeetCode
  numbers, and the `sources` each one gets (every list it is on).
- Batches of about 15–25 units per subagent, one topic each; each batch
  passes `pnpm validate` before the next wave starts.
- Brief them on rules 11–12 of `add-snippet`: cross-checks wherever a brute
  force is easy, authored blanks on at least 30% of new problems.
- When the main checkout is busy (code changes, long test runs), run the
  subagents with worktree isolation and merge their branches afterwards; they
  only add files under `content/`, so merges don't conflict.
- After merging: a mutation spot-check (mutate ~20 random new solutions with
  an off-by-one, a wrong comparison or a missing edge case; the tests must
  fail; strengthen any that don't).

## 3. Integrate

1. `pnpm validate` over everything; fix or send back.
2. `pnpm e2e:content` (the typing test over every snippet × 3 presets); fix
   per `.claude/skills/validate-content/SKILL.md`.
3. Spot-read a sample of files from each agent for correctness, canonical
   style and prompts in our own words.
4. `pnpm check`, update `docs/BUILD_LOG.md` (counts per category), commit
   `feat(content): …`.

### Phase 2.5 additions (syntax drills)

- Drill sets were retired by the question track (S6): a batch of recall
  tasks is a batch of concept files (skill `add-question`, one subagent per
  topic). Re-solve variants still live in `content/problems/` (rule 19).
- One subagent per group of 3–4 sets; give each its sets (number, topic,
  must-include list from the build prompt's catalogue), the seed items of the
  sheet it must reproduce faithfully (same intent, setup values and expected
  results, tagged `seed`), and the minimum counts (10+ items per set, 2+
  non-write items per set, mixed difficulty).
- Every batch passes `pnpm validate` before integration. Then a mutation
  spot-check of drills: `node tools/run_python.mjs tools/drill_mutation_check.py`
  (changes answers slightly; every check must catch it).
- `pnpm e2e:content` types every drill and every accepted alternative.

### Question track (concept files)

- Questions live in `content/questions/**/<concept>.yaml` (format:
  `docs/QUESTION_FORMAT.md`; rules: `.claude/skills/add-question/SKILL.md`).
  Brief each subagent with its folder, the snippets or topics to cover, the
  per-type numbers to reach, and "follow the add-question skill".
- Generators make drafts (`_`-prefixed files, invisible to the app and the
  validator) the writers finish: `tools/problems_to_questions.py` (a concept
  per problem: pattern, complexity, fill over the authored blanks, parsons,
  graded by the problem's own tests). Writers rename a finished draft.
- Each batch: `pnpm validate` (proves every question), the cross-check test
  (`tests/questions-crosscheck.test.ts`), `tools/mutation_check_questions.py
  --file …`, then `pnpm e2e:questions` after merging.
- Count by type and topic when integrating (production types at least half
  of all questions; every problem has a pattern question).
