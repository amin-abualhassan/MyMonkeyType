/**
 * P2-3 fill-in-the-blank end to end on the practice page: blanks drawn as
 * placeholders sized to the answer, Tab / Shift+Tab between blanks in both
 * mistake modes, the hint revealing the current blank's next token, results
 * with each blank's first try, and the record (mode, density, seed, blanks).
 */
import { expect, test, type Page } from "@playwright/test";
import type { AttemptRecord } from "../app/src/data/schema.ts";
import { layoutInfo, sessionGapSpecs, waitForSession } from "./gaps.ts";
import { PLANNER_PRESETS, planGaps } from "./planner.ts";
import { resetUser } from "./practice-helpers.ts";
import { perform } from "./typing.ts";

const ID = "algo.graph.dijkstra";

async function open(page: Page, mode: "strict" | "free", extra = "") {
  await page.goto(
    `/?snippet=${ID}&preset=leetcode&mode=${mode}&fade=0&seed=5&pmode=cloze${extra}`,
  );
  await waitForSession(page);
}

async function caret(page: Page) {
  return page.evaluate(() => {
    const s = (
      window as unknown as {
        __mmt: {
          session: {
            editor: {
              getModel(): { getOffsetAt(p: unknown): number };
              getPosition(): unknown;
            };
            gapRanges: { start: number; end: number }[];
          };
        };
      }
    ).__mmt.session;
    return {
      at: s.editor.getModel().getOffsetAt(s.editor.getPosition()),
      ranges: s.gapRanges.map((r) => ({ ...r })),
    };
  });
}

test.beforeEach(async ({ request }) => {
  await resetUser(request);
});

test("blanks show as placeholders the length of the answer", async ({
  page,
}) => {
  await open(page, "strict");
  const specs = await sessionGapSpecs(page);
  expect(specs.length).toBeGreaterThan(1);
  const placeholders = await page
    .locator(".mmt-overlay .mmt-blank")
    .evaluateAll((els) => els.map((e) => e.textContent ?? ""));
  // every untyped blank has one (the first may be partly pre-typed indentation)
  expect(placeholders.length).toBe(specs.length);
  specs.forEach((g, i) => {
    expect(placeholders[i]).toBe("_".repeat(g.target.length - g.startIndent));
  });
});

for (const mode of ["strict", "free"] as const) {
  test(`${mode}: type the blanks, Tab and Shift+Tab between them, results`, async ({
    page,
  }) => {
    await open(page, mode);
    const specs = await sessionGapSpecs(page);
    const keys = planGaps(specs, PLANNER_PRESETS.leetcode);
    // the first blank: the caret jumps on to the second
    await perform(page, keys[0]!);
    let c = await caret(page);
    expect(c.at).toBe(c.ranges[1]!.end);
    // back to the first, then Tab (end of a completed blank) jumps forward
    await page.keyboard.press("Shift+Tab");
    c = await caret(page);
    expect(c.at).toBe(c.ranges[0]!.end);
    await page.keyboard.press("Tab");
    c = await caret(page);
    expect(c.at).toBe(c.ranges[1]!.end);
    // the remaining blanks, in order
    for (const k of keys.slice(1)) await perform(page, k);
    const done = await layoutInfo(page, "app");
    expect(done.done).toBe(true);
    expect(done.errors).toBe(0);
    await expect(page.getByTestId("cloze-results")).toBeVisible();
    await expect(page.getByTestId("cloze-total")).toHaveText(
      String(specs.length),
    );
    await expect(page.getByTestId("cloze-correct")).toHaveText(
      String(specs.length),
    );
  });
}

test("free mode: a wrong blank is kept until fixed; its first try is recorded", async ({
  page,
}) => {
  await open(page, "free");
  const specs = await sessionGapSpecs(page);
  const first = specs[0]!;
  // a wrong answer, then fix it
  await page.keyboard.type("zz");
  let info = await layoutInfo(page, "app");
  expect(info.errors).toBe(1);
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  const keys = planGaps(specs, PLANNER_PRESETS.leetcode);
  for (const k of keys) await perform(page, k);
  info = await layoutInfo(page, "app");
  expect(info.done).toBe(true);
  await expect(page.getByTestId("cloze-correct")).toHaveText(
    String(specs.length - 1),
  );
  const res = await page.request.get("/api/attempts");
  const all = ((await res.json()) as { attempts: AttemptRecord[] }).attempts;
  const a = all.filter((x) => x.snippetId === ID).at(-1)!;
  expect(a.mode).toBe("cloze");
  expect(a.cloze?.density).toBe("medium");
  expect(a.cloze?.seed).toBeGreaterThan(0);
  expect(a.cloze?.blanks).toHaveLength(specs.length);
  expect(a.cloze?.blanks[0]!.answer).toBe(
    first.target.slice(first.startIndent),
  );
  expect(a.cloze?.blanks[0]!.firstTry.trim()).toBe("zz");
  expect(a.cloze?.blanks[0]!.errors).toBe(1);
});

test("the hint reveals the next token of the current blank in its placeholder", async ({
  page,
}) => {
  await open(page, "strict");
  const specs = await sessionGapSpecs(page);
  await page.keyboard.press("Control+;");
  const first = await page
    .locator(".mmt-overlay .mmt-blank")
    .first()
    .textContent();
  const answer = specs[0]!.target.slice(specs[0]!.startIndent);
  const token = /^[A-Za-z_][A-Za-z0-9_]*|^\S/.exec(answer)![0];
  expect(first?.startsWith(token)).toBe(true);
  expect(first?.length).toBe(answer.length);
});

test("show length off: a short placeholder instead of the answer's length", async ({
  page,
}) => {
  await open(page, "strict", "&showlen=0");
  const texts = await page
    .locator(".mmt-overlay .mmt-blank")
    .evaluateAll((els) => els.map((e) => e.textContent ?? ""));
  expect(texts.length).toBeGreaterThan(0);
  for (const t of texts) expect(t).toBe("…");
});
