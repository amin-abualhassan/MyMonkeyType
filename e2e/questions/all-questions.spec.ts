/**
 * `pnpm e2e:questions` (question track S9): every question of the content,
 * through the real server's `/api/answer`:
 *
 * - the standard answer passes;
 * - every wrong option of a choice or pattern question fails, with its why;
 * - for code types, of up to 3 automatic mutants at least one fails, and the
 *   survivors are logged to test-results/questions-surviving-mutants.txt.
 */
import { spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { expect, test, type APIRequestContext } from "@playwright/test";
import { buildIndex } from "../../app/src/content/indexer.ts";
import {
  parsonsLines,
  templateParts,
  type ChoiceOption,
  type PatternOption,
  type Question,
} from "../../app/src/content/question-types.ts";
import { E2E_CONTENT_DIR } from "../../playwright.config.ts";

const SURVIVORS = path.resolve("test-results/questions-surviving-mutants.txt");

type Verdict = {
  ok: boolean;
  kind: string;
  reason: string;
  whys?: Record<string, string>;
};
type Mutant = { what: string; answer: unknown };

export function standardAnswer(q: Question): unknown {
  switch (q.type) {
    case "write":
    case "fix":
    case "predict":
    case "trace":
      return q.answer;
    case "fill":
      return templateParts(q.template ?? "").fillers;
    case "parsons":
      return {
        lines: parsonsLines(q)
          .map((l, i) => ({ i, indent: l.indent, distractor: l.distractor }))
          .filter((l) => !l.distractor)
          .map(({ i, indent }) => ({ i, indent })),
      };
    case "choice":
    case "pattern":
      return (q.options ?? []).flatMap((o, i) => (o.correct ? [i] : []));
    case "complexity":
      return { time: q.time, space: q.space };
  }
}

async function submit(
  request: APIRequestContext,
  questionId: string,
  answer: unknown,
): Promise<Verdict> {
  const res = await request.post("/api/answer", {
    data: { questionId, answer },
  });
  expect(res.status(), `${questionId}: HTTP ${res.status()}`).toBe(200);
  return (await res.json()) as Verdict;
}

const concepts = buildIndex(E2E_CONTENT_DIR).concepts;

function mutantsFor(): Record<string, Mutant[]> {
  const r = spawnSync(
    "node",
    [
      "tools/run_python.mjs",
      "tools/grader/question_mutants.py",
      E2E_CONTENT_DIR,
    ],
    { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 },
  );
  if (r.status !== 0)
    throw new Error(`question_mutants.py failed: ${r.stderr}`);
  return JSON.parse(r.stdout) as Record<string, Mutant[]>;
}

const mutants = mutantsFor();

test.beforeAll(() => mkdirSync(path.dirname(SURVIVORS), { recursive: true }));

test("the content has questions", () => {
  expect(concepts.length).toBeGreaterThan(0);
});

for (const concept of concepts) {
  test(concept.id, async ({ request }) => {
    for (const q of concept.questions) {
      const std = await submit(request, q.id, standardAnswer(q));
      expect(std.ok, `${q.id}: the standard answer fails: ${std.reason}`).toBe(
        true,
      );

      if (q.type === "choice" || q.type === "pattern") {
        const options = (q.options ?? []) as (ChoiceOption | PatternOption)[];
        for (const [i, o] of options.entries()) {
          if (o.correct) continue;
          const picks = q.multi ? [...(standardAnswer(q) as number[]), i] : [i];
          const v = await submit(request, q.id, picks);
          expect(v.ok, `${q.id}: wrong option ${i + 1} passes`).toBe(false);
          if (o.why) {
            const shown = q.multi ? v.whys?.[String(i)] : v.reason;
            expect(shown, `${q.id}: option ${i + 1} doesn't show its why`).toBe(
              o.why,
            );
          }
        }
      }

      const ms = mutants[q.id] ?? [];
      if (ms.length) {
        let killed = 0;
        for (const m of ms) {
          const v = await submit(request, q.id, m.answer);
          if (!v.ok) killed++;
          else appendFileSync(SURVIVORS, `${q.id}: ${m.what}\n`);
        }
        expect(
          killed,
          `${q.id}: none of ${ms.length} mutants fails`,
        ).toBeGreaterThan(0);
      }
    }
  });
}
