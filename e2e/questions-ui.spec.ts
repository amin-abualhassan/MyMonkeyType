/**
 * The question track's answering UI (S2.3, S2.4, S4, S9), keyboard only:
 * every type end to end, a correct non-standard answer for write, fill, fix
 * and parsons, wrong-answer feedback with the why, hints and reveal
 * recorded, a retry that doesn't change what was recorded, Save my version
 * then the typing track accepting it, and Type it.
 */
import { expect, test, type Page } from "@playwright/test";
import type { QuestionAttempt } from "../app/src/data/question-schema.ts";
import type { UserState } from "../app/src/data/schema.ts";
import { resetUser, waitForEditor } from "./practice-helpers.ts";

const HEAP = "py.heapq.max-heap";
const MAP = "pattern.complement-map";

async function openQuestions(page: Page, ids: string[]): Promise<void> {
  await page.goto(
    `/?pmode=questions&preset=vscode&qid=${ids.map(encodeURIComponent).join(",")}`,
  );
  await expect(page.getByTestId("question")).toBeVisible();
}

async function attemptsFor(
  page: Page,
  questionId: string,
): Promise<QuestionAttempt[]> {
  const res = await page.request.get("/api/question-attempts");
  const all = ((await res.json()) as { attempts: QuestionAttempt[] }).attempts;
  return all.filter((a) => a.questionId === questionId);
}

/** The newest attempt on a question once there are `n` of them. */
async function lastAttempt(
  page: Page,
  questionId: string,
  n: number,
): Promise<QuestionAttempt> {
  let list: QuestionAttempt[] = [];
  await expect
    .poll(async () => {
      list = await attemptsFor(page, questionId);
      return list.length;
    })
    .toBe(n);
  return list[list.length - 1]!;
}

const feedback = (page: Page) => page.getByTestId("q-feedback");

/** Clicks the option whose text or code is `label` by its shown number (keys 1-5). */
async function keyForOption(page: Page, label: string): Promise<string> {
  const buttons = page.locator("[data-testid^='q-option-']");
  const n = await buttons.count();
  for (let k = 0; k < n; k++) {
    if (
      (await buttons.nth(k).innerText()).replace(/^\d+\s*/, "").trim() === label
    )
      return String(k + 1);
  }
  throw new Error(`no option ${label}`);
}

test.beforeEach(async ({ request }) => {
  await resetUser(request);
});

test("choice: a wrong pick shows its why and the right option; a retry doesn't change what was recorded", async ({
  page,
}) => {
  const id = `${HEAP}.c1`;
  const before = (await attemptsFor(page, id)).length;
  await openQuestions(page, [id]);
  await page.keyboard.press(await keyForOption(page, "max(h)"));
  await page.keyboard.press("Enter");
  await expect(feedback(page)).toHaveAttribute("data-ok", "false");
  await expect(page.getByTestId("q-reason")).toHaveText(
    "Looks at the stored negatives, so it returns -1, and it doesn't pop.",
  );
  await expect(page.locator("[data-option] >> text=✓")).toHaveCount(0);
  const first = await lastAttempt(page, id, before + 1);
  expect(first.ok).toBe(false);
  expect(first.wrongOptions).toEqual([2]);
  expect(first.type).toBe("choice");
  // try again (keyboard: Tab to the button, Enter), then the right one
  await page.getByTestId("q-retry").focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press(await keyForOption(page, "-heapq.heappop(h)"));
  await page.keyboard.press("Enter");
  await expect(feedback(page)).toHaveAttribute("data-ok", "true");
  // still one attempt, still wrong: only the first submission counts
  await page.waitForTimeout(300);
  const after = await attemptsFor(page, id);
  expect(after.length).toBe(before + 1);
  expect(after[after.length - 1]!.ok).toBe(false);
});

test("write: a correct non-standard answer passes, says it differs, and Save my version is accepted by the typing track", async ({
  page,
}) => {
  const id = `${HEAP}.w2`;
  await openQuestions(page, [id]);
  await page.locator("[data-testid=q-code] .monaco-editor").click();
  // auto-indent after the colon comes from the editor preset
  await page.keyboard.type("mh = []\nfor v in (8, 1, 5):\n");
  await page.keyboard.type("heapq.heappush(mh, -v)\n");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.type("largest = -heapq.heappop(mh)");
  await page.keyboard.press("Control+Enter");
  await expect(feedback(page)).toHaveAttribute("data-ok", "true");
  await expect(page.getByTestId("q-differs")).toBeVisible();
  const a = await lastAttempt(page, id, (await attemptsFor(page, id)).length);
  expect(a.matchedStandard).toBe(false);
  expect(String(a.answer)).toContain("for v in (8, 1, 5):");
  await page.getByTestId("q-save-mine").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("q-save-mine")).toHaveText(
    "saved as your version",
  );
  await expect
    .poll(async () => {
      const u = (await (
        await page.request.get("/api/user")
      ).json()) as UserState;
      return u.myVersions?.find((m) => m.questionId === id)?.unitId ?? null;
    })
    .toBe(HEAP);

  // the typing track: the snippet unit accepts your version
  await page.goto(`/?snippet=${HEAP}&preset=vscode&mode=strict&fade=0`);
  await waitForEditor(page);
  await page.keyboard.type("mh = []\nfor v in (8, 1, 5):\n");
  await page.keyboard.type("heapq.heappush(mh, -v)\n");
  await page.keyboard.press("Backspace");
  await page.keyboard.type("largest = -heapq.heappop(mh)");
  await expect(page.getByTestId("result-status")).toBeVisible();
});

test("fill: any filler that passes is right; Tab moves between blanks", async ({
  page,
}) => {
  const id = `${HEAP}.f1`;
  await openQuestions(page, [id]);
  await expect(page.getByTestId("q-blank-1")).toBeFocused();
  await page.keyboard.type("-1 * x");
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("q-blank-2")).toBeFocused();
  await page.keyboard.type("-heapq.heappop(h)");
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByTestId("q-blank-1")).toBeFocused();
  await page.keyboard.press("Control+Enter");
  await expect(feedback(page)).toHaveAttribute("data-ok", "true");
  await expect(page.getByTestId("q-differs")).toBeVisible();
  const a = await lastAttempt(page, id, (await attemptsFor(page, id)).length);
  expect(a.answer).toEqual(["-1 * x", "-heapq.heappop(h)"]);
  expect(a.matchedStandard).toBe(false);
});

test("fix: the buggy code is in the editor and a different correct fix passes", async ({
  page,
}) => {
  const id = `${MAP}.fx1`;
  await openQuestions(page, [id]);
  await expect(page.getByTestId("q-prompt")).toContainText(
    "pairing the 3 with itself",
  );
  const ed = page.locator("[data-testid=q-code] .monaco-editor");
  await expect(ed).toContainText("seen[num] = i");
  await ed.click();
  await page.keyboard.press("Control+A");
  await page.keyboard.type("def two_sum(nums, target):\n");
  await page.keyboard.type("seen = {}\n");
  await page.keyboard.type("for i, num in enumerate(nums):\n");
  await page.keyboard.type("j = seen.get(target - num)\n");
  await page.keyboard.type("if j is not None:\n");
  await page.keyboard.type("return [j, i]\n");
  await page.keyboard.type("seen[num] = i\n");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.type("return []");
  await page.keyboard.press("Control+Enter");
  await expect(feedback(page)).toHaveAttribute("data-ok", "true");
  await expect(page.getByTestId("q-differs")).toBeVisible();
});

test("parsons: arranged with the keyboard (move, indent, exclude); another order that runs right counts", async ({
  page,
}) => {
  const id = `${HEAP}.s1`;
  await openQuestions(page, [id]);
  const rows = page.locator("[data-testid^='q-line-']");
  await expect(rows).toHaveCount(5);
  // wanted: the three pushes in any order, then `top = -heapq.heappop(h)`;
  // the distractor excluded. Bring each line to its place with Alt+arrows.
  const order = async () =>
    rows.evaluateAll((els) => els.map((e) => e.textContent ?? ""));
  const want = [
    "heappush(h, -8)",
    "heappush(h, -5)",
    "heappush(h, -1)",
    "top = -heapq",
  ];
  for (let k = 0; k < want.length; k++) {
    const texts = await order();
    const at = texts.findIndex((t) => t.includes(want[k]!));
    await rows.nth(at).focus();
    for (let m = at; m > k; m--) await page.keyboard.press("Alt+ArrowUp");
  }
  // the last row is the distractor: exclude it
  await rows.nth(4).focus();
  await expect(rows.nth(4)).toContainText("top = heapq.heappop(h)");
  await page.keyboard.press("x");
  await expect(rows.nth(4)).toHaveAttribute("data-excluded", "true");
  await page.keyboard.press("Control+Enter");
  await expect(feedback(page)).toHaveAttribute("data-ok", "true");
  const a = await lastAttempt(page, id, (await attemptsFor(page, id)).length);
  expect(a.matchedStandard).toBe(false);
});

test("parsons with your own indentation; a placed distractor fails with its why", async ({
  page,
}) => {
  const id = `${MAP}.ps1`;
  await openQuestions(page, [id]);
  const rows = page.locator("[data-testid^='q-line-']");
  const want = [
    "seen = {}",
    "for i, num",
    "if target - num",
    "pair = (",
    "seen[num] = i",
    "seen[num] = num",
  ];
  const indents = [0, 0, 1, 2, 1, 0];
  for (let k = 0; k < want.length; k++) {
    const texts = await rows.evaluateAll((els) =>
      els.map((e) => e.textContent ?? ""),
    );
    const at = texts.findIndex((t) => t.includes(want[k]!));
    await rows.nth(at).focus();
    for (let m = at; m > k; m--) await page.keyboard.press("Alt+ArrowUp");
    for (let t = 0; t < indents[k]!; t++) await page.keyboard.press("Tab");
  }
  // first try with the distractor still in
  await page.keyboard.press("Control+Enter");
  await expect(feedback(page)).toHaveAttribute("data-ok", "false");
  await expect(page.getByTestId("q-reason")).toContainText(
    "(its index), not the number itself",
  );
  // try again: exclude it
  await page.getByTestId("q-retry").focus();
  await page.keyboard.press("Enter");
  await rows.nth(5).focus();
  await page.keyboard.press("x");
  await page.keyboard.press("Control+Enter");
  await expect(feedback(page)).toHaveAttribute("data-ok", "true");
});

test("predict: Ctrl+; tells the answer's type (recorded as a hint), then a value", async ({
  page,
}) => {
  const id = `${HEAP}.p1`;
  const n = (await attemptsFor(page, id)).length;
  await openQuestions(page, [id]);
  await expect(page.getByTestId("q-value")).toBeFocused();
  await page.keyboard.press("Control+;");
  await expect(page.getByTestId("q-hint")).toHaveText(
    "hint · The answer is an int.",
  );
  await page.keyboard.type("-8");
  await page.keyboard.press("Enter");
  await expect(feedback(page)).toHaveAttribute("data-ok", "true");
  const a = await lastAttempt(page, id, n + 1);
  expect(a.hints).toBe(1);
  expect(a.ok).toBe(true);
});

test("trace: a wrong value shows the right one; reveal is recorded", async ({
  page,
}) => {
  const id = `${HEAP}.t1`;
  const n = (await attemptsFor(page, id)).length;
  await openQuestions(page, [id]);
  await page.keyboard.press("Control+'");
  await expect(page.getByTestId("q-revealed")).toContainText("8");
  await page.keyboard.type("5");
  await page.keyboard.press("Enter");
  await expect(feedback(page)).toHaveAttribute("data-ok", "false");
  await expect(page.getByTestId("q-reason")).toHaveText("It is 8 there.");
  const a = await lastAttempt(page, id, n + 1);
  expect(a.revealed).toBe(true);
});

test("pattern and complexity: number keys pick, Shift+number picks space", async ({
  page,
}) => {
  await openQuestions(page, [`${MAP}.pt1`, `${MAP}.cx1`]);
  await page.keyboard.press(await keyForOption(page, "hashing"));
  await page.keyboard.press("Enter");
  await expect(feedback(page)).toHaveAttribute("data-ok", "true");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("question")).toHaveAttribute(
    "data-type",
    "complexity",
  );
  // O(n) is chip 3 in the n row for both
  await page.keyboard.press("3");
  await page.keyboard.press("Shift+Digit2");
  await expect(page.getByTestId("q-space-2")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.keyboard.press("Enter");
  await expect(feedback(page)).toHaveAttribute("data-ok", "false");
  await expect(page.getByTestId("q-reason")).toHaveText(
    "Not quite: space is O(n).",
  );
  await page.getByTestId("q-retry").focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Shift+Digit3");
  await page.keyboard.press("Enter");
  await expect(feedback(page)).toHaveAttribute("data-ok", "true");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("q-summary")).toBeVisible();
  await expect(page.getByTestId("q-summary-right")).toHaveText("1");
});

test("Type it: the standard answer typed with the typing engine, recorded as practice", async ({
  page,
}) => {
  const id = `${HEAP}.f1`;
  await openQuestions(page, [id]);
  await page.keyboard.type("-x");
  await page.keyboard.press("Tab");
  await page.keyboard.type("-heapq.heappop(h)");
  await page.keyboard.press("Enter");
  await expect(feedback(page)).toHaveAttribute("data-ok", "true");
  await page.getByTestId("q-type-it").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("q-typeit")).toBeVisible();
  await page.waitForFunction(() =>
    Boolean(
      (window as unknown as { __mmt?: { session: unknown } }).__mmt?.session,
    ),
  );
  await page
    .locator("[data-testid=q-typeit] .mmt-overlay .monaco-editor")
    .click();
  await page.keyboard.type("for x in nums:\n");
  await page.keyboard.type("heapq.heappush(h, -x)\n");
  await page.keyboard.press("Backspace");
  await page.keyboard.type("largest = -heapq.heappop(h)");
  await expect(page.getByTestId("q-typeit")).toHaveCount(0);
  await expect
    .poll(
      async () =>
        (await attemptsFor(page, id)).filter((a) => a.kind === "typed").length,
    )
    .toBeGreaterThan(0);
  const typed = (await attemptsFor(page, id))
    .filter((a) => a.kind === "typed")
    .at(-1)!;
  expect(typed.typed?.completed).toBe(true);
  expect(typed.phase).toBe("practice");
});

test("options come in a fresh order each time a question is shown (S3)", async ({
  page,
}) => {
  const orders = new Set<string>();
  for (let k = 0; k < 4; k++) {
    await openQuestions(page, [`${HEAP}.c1`]);
    const texts = await page
      .locator("[data-testid^='q-option-']")
      .allInnerTexts();
    orders.add(texts.map((t) => t.replace(/^\d+\s*/, "").trim()).join("|"));
    // the seed moves with the clock (seconds)
    await page.waitForTimeout(1100);
  }
  expect(orders.size).toBeGreaterThan(1);
});
