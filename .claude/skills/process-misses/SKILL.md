---
name: process-misses
description: Turn the unprocessed entries of MyMonkeyType's "my misses" inbox (content/_inbox/misses.md, things the user had to look up) into 1-3 checked syntax drills each in content/drills/my-misses/, validate them, mark the entries processed and commit. Use when the user says /process-misses or asks to turn their misses into drills.
---

# Process misses

The app's "Note a miss" box appends lines to `content/_inbox/misses.md`:

```
- [ ] 2026-11-29T11:30:00.000Z | lc.two-sum | how to get a dict value with a default
```

(`<time> | <context: the unit they were on, or -> | <what they looked up>`).
This skill turns each unprocessed (`[ ]`) entry into drills.

## Steps

1. Read `content/_inbox/misses.md`; list the `[ ]` entries. If there are
   none, say so and stop.
2. For each entry, read its context unit (search `content/` for the id) to
   see what the user was doing. Decide 1–3 drills that would have saved the
   look-up: the exact API or idiom (`write`), what a tricky line evaluates to
   (`predict`), a typical wrong form (`fix`), or the same thing in another
   style (`translate`). Small and specific beats broad.
3. Add them as items to `content/drills/my-misses/my_misses.py` (create it
   on first use: id `drill.my-misses`, title `My misses`, `kind: drill`,
   topics from `content/_vocab.yaml`). Follow `.claude/skills/add-snippet/SKILL.md`
   rules 13–18 and `docs/CONTENT_FORMAT.md` "Drills": a prompt in our own
   words, a drill type, a check (`expect` / `expect_stdout` / `check`), notes
   with the why, tag `miss`, item ids that describe the skill
   (`dict-get-default`), unique in the file.
4. Validate: `node tools/run_python.mjs tools/validate_snippets.py content/drills/my-misses/my_misses.py`
   until clean (`py -3 -m ruff format <file>` fixes formatting). Never weaken
   a check to make it pass.
5. Mark each processed entry: tick it and append its drill unit ids, keeping
   the line otherwise as it was:
   `- [x] 2026-11-29T11:30:00.000Z | lc.two-sum | how to get … → drill.my-misses.dict-get-default`
6. If the app or tests changed nothing else, run `pnpm validate` and
   `pnpm test`; commit `feat(content): drills from my misses` with the inbox
   and the drill file.

The drills appear in the app at once (live reload): Library → drill sets →
"My misses", and the Syntax drills recipe brings them in as new drills.
