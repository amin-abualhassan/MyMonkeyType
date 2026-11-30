/**
 * The question track in the app (S5, S7): solve from blank (the snippet's
 * tests decide, a failing test is named, the attempt lands on the typing
 * card), the Concept review recipe, quick picks, Library → Concepts,
 * Stats → Questions and the Today panel's concepts row.
 */
import { expect, test, type Page } from "@playwright/test";
import type { AttemptRecord } from "../app/src/data/schema.ts";
import {
  clearQuestionHistory,
  openSetup,
  query,
  resetUser,
} from "./practice-helpers.ts";

const BODY_LINES = [
  "seen = set()",
  "for num in nums:",
  "if num in seen:",
  "return True",
];

async function lastAttempt(
  page: Page,
  snippetId: string,
): Promise<AttemptRecord | undefined> {
  const res = await page.request.get("/api/attempts");
  return ((await res.json()) as { attempts: AttemptRecord[] }).attempts
    .filter((a) => a.snippetId === snippetId)
    .at(-1);
}

test.beforeEach(async ({ request }) => {
  await resetUser(request);
  // the concept states these tests expect start from no question history
  clearQuestionHistory();
});

test("solve from blank: the signature is locked, a failing test is named, a correct body passes and is recorded on the card", async ({
  page,
}) => {
  const id = "lc.contains-duplicate";
  await page.goto(`/?pmode=solve&ids=${id}&size=all&preset=vscode`);
  const solve = page.getByTestId("solve");
  await expect(solve).toBeVisible();
  await expect(page.getByTestId("solve-prompt")).toContainText(
    "shows up more than once",
  );
  const ed = page.locator("[data-testid=q-code] .monaco-editor");
  await expect(ed).toContainText(
    "def containsDuplicate(self, nums: List[int]) -> bool:",
  );
  await ed.click();
  await page.keyboard.press("Control+End");
  // the body starts indented under the signature
  await page.keyboard.type("return False");
  await page.keyboard.press("Control+Enter");
  await expect(page.getByTestId("solve-feedback")).toHaveAttribute(
    "data-ok",
    "false",
  );
  await expect(page.getByTestId("solve-reason")).toContainText(
    /^test_\w+ failed: /,
  );
  await expect(page.getByTestId("solve-standard")).toContainText(
    "seen = set()",
  );
  await expect
    .poll(async () => (await lastAttempt(page, id))?.mode)
    .toBe("solve");
  const rec = (await lastAttempt(page, id))!;
  expect(rec.solve?.ok).toBe(false);
  expect(rec.solve?.verdict).toBe("test-failed");
  expect(rec.fadeLevel).toBe(3);

  // try again: a correct body passes (still one recorded attempt)
  await page.getByTestId("solve-retry").click();
  await ed.click();
  await page.keyboard.press("Control+End");
  // select the body line (not its indentation) and type over it
  await page.keyboard.press("Shift+Home");
  for (const line of BODY_LINES) {
    await page.keyboard.type(line);
    await page.keyboard.press("Enter");
  }
  // after `return True` the editor dedents to the `if`; one more back to the loop
  await page.keyboard.type("seen.add(num)\n");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.type("return False");
  await page.keyboard.press("Control+Enter");
  await expect(page.getByTestId("solve-feedback")).toHaveAttribute(
    "data-ok",
    "true",
  );
  await expect(page.getByTestId("solve-reason")).toHaveText("All tests pass.");
  const all = (
    (await (await page.request.get("/api/attempts")).json()) as {
      attempts: AttemptRecord[];
    }
  ).attempts.filter((a) => a.snippetId === id && a.mode === "solve");
  expect(all).toHaveLength(1);
});

test("quick picks: Predict the output asks predict questions; Concept review starts its recipe", async ({
  page,
}) => {
  let drawer = await openSetup(page, "");
  await drawer.locator('[data-quick="qtype-predict"]').click();
  await expect.poll(() => query(page).get("pmode")).toBe("questions");
  expect(query(page).get("qtype")).toBe("predict");
  await expect(page.getByTestId("question")).toHaveAttribute(
    "data-type",
    "predict",
  );

  drawer = await openSetup(page, "");
  await drawer.locator('[data-quick="concept-review"]').click();
  await expect(page.getByTestId("recipe-interstitial")).toContainText(
    "Concept review (15 min)",
  );
  // no concept is due in a fresh history: the due step passes over on its own
  await expect(page.getByTestId("recipe-step-label")).toHaveText(
    "questions · up to today's limit",
  );
  await expect(page.getByTestId("recipe-interstitial")).toContainText(
    "step 2 of 3",
  );
  await page.getByTestId("recipe-continue").click();
  // the step asks new and learning concepts: a new concept opens with its
  // intro; drill attempts left in the history by earlier specs make some
  // concepts learning (S6), whose questions come first
  await expect(
    page.getByTestId("q-intro").or(page.getByTestId("question")),
  ).toBeVisible();
  expect(query(page).get("pmode")).toBe("questions");
  expect(query(page).get("qstate")).toBe("new,learning");
});

test("the palette: Concept review, a type pick, a topic and a concept", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByTestId("page-practice")).toBeVisible();
  for (const [text, id] of [
    ["name the pattern", "question-qtype-pattern"],
    ["questions by topic: heap", "question-topic-heap"],
    ["practise concept: max-heap via", "concept-py.heapq.max-heap"],
  ] as const) {
    await page.keyboard.press("Control+Shift+P");
    await page.getByTestId("palette-input").fill(text);
    await expect(page.locator("[data-command]").first()).toHaveAttribute(
      "data-command",
      id,
    );
    await page.keyboard.press("Enter");
    // a new concept opens with its intro (the learning flow)
    await expect(
      page.getByTestId("question").or(page.getByTestId("q-intro")),
    ).toBeVisible();
  }
  expect(query(page).get("qconcept")).toBe("py.heapq.max-heap");
});

test("Library → Concepts: filters, the drawer with each question's numbers, practise this concept", async ({
  page,
}) => {
  // answer one question first, so its numbers show
  await page.goto("/?pmode=questions&qid=py.heapq.max-heap.p1");
  await page.getByTestId("q-value").fill("-8");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("q-feedback")).toHaveAttribute(
    "data-ok",
    "true",
  );

  await page.goto("/library?view=concepts");
  const view = page.getByTestId("concepts-view");
  await expect(view).toBeVisible();
  const row = view.locator('[data-concept="py.heapq.max-heap"]');
  // the sample concept: its own questions plus the heapq drill it took over (S6)
  await expect(row.locator("[data-col=types]")).toContainText("write 3");
  await expect(row.locator("[data-col=state]")).toHaveText("learning");
  // a type filter narrows the table
  await view.locator('[data-filter-type="complexity"]').click();
  await expect(row).toHaveCount(0);
  await expect(
    view.locator('[data-concept="pattern.complement-map"]'),
  ).toBeVisible();
  await view.locator('[data-filter-type="complexity"]').click();
  await row.click();
  const drawer = page.getByTestId("concept-drawer");
  await expect(
    drawer.locator('[data-question="py.heapq.max-heap.p1"] [data-col=q-stats]'),
  ).toContainText("1/1 ✓");
  await page.getByTestId("practise-concept").click();
  await expect
    .poll(() => query(page).get("qconcept"))
    .toBe("py.heapq.max-heap");
  await expect(
    page.getByTestId("question").or(page.getByTestId("q-intro")),
  ).toBeVisible();
});

test("Stats → Questions and the Today panel count concepts", async ({
  page,
}) => {
  await page.goto("/?pmode=questions&qid=pattern.complement-map.pt1");
  await expect(page.getByTestId("question")).toBeVisible();
  const opts = page.locator("[data-testid^='q-option-']");
  for (let k = 0; k < (await opts.count()); k++) {
    if ((await opts.nth(k).innerText()).includes("two pointers"))
      await page.keyboard.press(String(k + 1));
  }
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("q-feedback")).toHaveAttribute(
    "data-ok",
    "false",
  );

  await page.goto("/stats");
  const panel = page.getByTestId("stats-questions");
  await expect(panel).toBeVisible();
  await expect(
    panel.getByTestId("stats-q-types").locator('[data-bucket="pattern"]'),
  ).toBeVisible();
  await expect(panel.getByTestId("stats-misconceptions")).toContainText(
    "two pointers",
  );
  await expect(panel.getByTestId("stats-misconceptions")).toContainText(
    "needs the prices sorted",
  );

  await page.goto("/");
  const today = page.getByTestId("today-concepts");
  await expect(today).toBeVisible();
  expect(
    Number(await today.locator("[data-count=learning]").textContent()),
  ).toBeGreaterThanOrEqual(1);
  // Misconceptions now has a concept to ask about
  await page.keyboard.press("Control+Shift+P");
  await page.getByTestId("palette-input").fill("misconceptions");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("question")).toBeVisible();
  expect(query(page).get("qmis")).toBe("1");
});

test("Concept review's summary counts every question asked, revealed ones too", async ({
  page,
  request,
}) => {
  // one new concept a day: its intro, a recognition and a production question
  await resetUser(request, {
    settings: { questions: { newConceptsPerDay: 1 } },
  });
  await page.goto("/");
  await page.getByTestId("today-concept-review").click();
  await expect(page.getByTestId("recipe-step-label")).toHaveText(
    "questions · up to today's limit",
  );
  await page.getByTestId("recipe-continue").click();
  // every item of the step: intros are read, questions revealed and passed
  // (learning concepts from drill attempts earlier specs left may come too)
  let asked = 0;
  let intros = 0;
  const done = page
    .getByTestId("recipe-interstitial")
    .filter({ hasText: "step 3 of 3" });
  const intro = page.getByTestId("q-intro");
  await expect(page.getByTestId("question").or(intro)).toBeVisible();
  for (let k = 0; k < 60; k++) {
    await expect(page.getByTestId("question").or(intro).or(done)).toBeVisible();
    if (await done.isVisible()) break;
    if (await intro.isVisible()) {
      await intro.getByRole("button").click();
      intros++;
      await expect(intro).toHaveCount(0);
      continue;
    }
    await page.keyboard.press("Control+'");
    const skip = page.getByTestId("q-skip");
    await skip.click();
    asked++;
    // the next question shows no skip until it is revealed
    await expect(skip).toHaveCount(0);
  }
  // alone, the one new concept: its intro, a recognition and a production
  // question; after the drill specs, today's new concept went to a drill
  // concept, and its learning questions come instead
  expect(intros).toBeLessThanOrEqual(1);
  expect(asked).toBeGreaterThanOrEqual(intros === 1 ? 2 : 1);
  await page.keyboard.press("Alt+n");
  await expect(page.getByTestId("recipe-summary")).toBeVisible();
  await expect(
    page.getByTestId("recipe-steps").locator('[data-step="1"]'),
  ).toContainText(`${asked} questions · 0 right first time`);
  await expect(page.getByTestId("recipe-attempts")).toHaveText(String(asked));
});
