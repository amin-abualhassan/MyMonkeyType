---
name: process-misses
description: Turn the unprocessed entries of MyMonkeyType's "my misses" inbox (content/_inbox/misses.md, things the user had to look up) into question-track concepts (any question type) in content/questions/my-misses/, validate them, mark the entries processed and commit. Use when the user says /process-misses or asks to turn their misses into questions (or drills).
---

# Process misses

The app's "Note a miss" box appends lines to `content/_inbox/misses.md`:

```
- [ ] 2026-11-29T11:30:00.000Z | lc.two-sum | how to get a dict value with a default
```

(`<time> | <context: the unit or question they were on, or -> | <what they looked up>`).
This skill turns each unprocessed (`[ ]`) entry into question-track content.

## Steps

1. Read `content/_inbox/misses.md`; list the `[ ]` entries. If there are
   none, say so and stop.
2. For each entry, read its context (search `content/` for the id: a
   snippet, or a question `<concept>.<question>` in `content/questions/`) to
   see what the user was doing. Decide what would have saved the look-up:
   usually one concept with 3–5 questions in at least 2 types: the exact API
   or idiom (`write` with `requires` when the technique is the point), what a
   tricky line gives (`predict`), the typical wrong forms (`choice` whose
   distractors are the mistakes, each with a `why`), a `fill` of the key
   part, or a `fix` of the usual bug. Small and specific beats broad. If an
   existing concept already covers it, add questions to that concept
   instead (keep its ids).
3. Write `content/questions/my-misses/<concept-slug>.yaml` (id
   `miss.<concept-slug>`, tag `miss`), following
   `.claude/skills/add-question/SKILL.md` and `docs/QUESTION_FORMAT.md`:
   prompts in our own words, specs that catch the near misses, notes with the
   why.
4. Validate: `node tools/run_python.mjs tools/validate_snippets.py content/questions/my-misses/<file>.yaml`
   until `OK`, then `npx vitest run tests/questions-crosscheck.test.ts`.
   Never weaken a spec to make it pass.
5. Mark each processed entry: tick it and append the question ids, keeping
   the line otherwise as it was:
   `- [x] 2026-11-29T11:30:00.000Z | lc.two-sum | how to get … → miss.dict-get-default.w1, miss.dict-get-default.c1`
6. Run `pnpm validate` and `pnpm test`; commit `feat(content): questions from my misses`
   with the inbox and the concept files.

The concepts appear in the app at once (live reload): Library → Concepts, the
Concept review recipe brings them in as new concepts, and "Misconceptions"
picks them up once you miss an option.
