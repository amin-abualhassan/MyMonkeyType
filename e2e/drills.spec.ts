/**
 * Phase 2.5 drills in the practice page (D2.1–D2.5): recall-first (fade 3,
 * prompt with code, setup locked above), accepted alternatives, a predict
 * item, either quote style, reveal answer, and the time to the first key
 * recorded for drills only.
 */
import { expect, test, type Page } from "@playwright/test";
import { quoteSwaps } from "../app/src/engine/alternatives.ts";
import type { AttemptRecord } from "../app/src/data/schema.ts";
import { resetUser, snippet, scratchIndex } from "./practice-helpers.ts";
import { planAnswer, typeSnippet } from "./typing.ts";

async function openUnit(page: Page, id: string, extra = ""): Promise<void> {
  await page.goto(
    `/?snippet=${encodeURIComponent(id)}&preset=leetcode&mode=strict${extra}`,
  );
  await page.waitForFunction(() => {
    const h = (window as unknown as { __mmt?: { session: unknown } }).__mmt;
    return Boolean(h?.session);
  });
}

async function focusEditor(page: Page): Promise<void> {
  await page.locator(".mmt-overlay .monaco-editor").click();
}

/** The newest attempt in history (waits for the save after the results show). */
async function lastAttempt(page: Page, id?: string): Promise<AttemptRecord> {
  let last: AttemptRecord | undefined;
  await expect
    .poll(async () => {
      const res = await page.request.get("/api/attempts");
      const all = ((await res.json()) as { attempts: AttemptRecord[] })
        .attempts;
      last = all[all.length - 1];
      return id === undefined ? Boolean(last) : last?.snippetId === id;
    })
    .toBe(true);
  return last!;
}

const sessionAlt = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { __mmt: { session: { altIndex: number } } }).__mmt
        .session.altIndex,
  );

test.beforeEach(async ({ request }) => {
  await resetUser(request);
});

test("a drill starts from memory: fade 3, prompt with code, setup locked", async ({
  page,
}) => {
  await openUnit(page, "drill.gotchas.remove-while-iterating");
  await expect(page.getByTestId("fade-level")).toContainText("fade 3 (auto)");
  const prompt = page.getByTestId("prompt-panel");
  await expect(prompt).toContainText("This should drop the even numbers");
  // the fenced block renders as highlighted code
  await expect(prompt.getByTestId("prompt-code")).toContainText(
    "nums.remove(x)",
  );
  await expect(
    prompt.getByTestId("prompt-code").locator("[data-token]").first(),
  ).toBeVisible();
  // the setup is in the editor already, and isn't typed
  await expect(page.locator(".mmt-overlay .view-lines")).toContainText(
    "nums = [2, 4, 1, 6, 3]",
  );
  await focusEditor(page);
  const s = snippet("drill.gotchas.remove-while-iterating");
  const info = await typeSnippet(page, planAnswer(s, s.target, "leetcode"));
  expect(info.complete).toBe(true);
  await expect(page.getByTestId("attempt-result")).toBeVisible();
  await expect(page.getByTestId("result-form")).toHaveText("the main one");
  const a = await lastAttempt(page, "drill.gotchas.remove-while-iterating");
  expect(a.fadeLevel).toBe(3);
  expect(typeof a.firstKeyMs).toBe("number");
  expect(a.alt).toBeUndefined();
});

test("a click in the setup puts the caret back where the answer goes", async ({
  page,
}) => {
  // content gate finding: with a tall setup, a click landed in the locked
  // setup and every key after it was dropped
  const s = snippet("drill.strings-building.compare-count-lists");
  await openUnit(page, s.id, "&fade=0");
  await page
    .locator(".mmt-overlay .monaco-editor .view-line", {
      hasText: "def counts(w):",
    })
    .click();
  const info = await typeSnippet(page, planAnswer(s, s.target, "leetcode"));
  expect(info.complete).toBe(true);
  expect(info.errors).toBe(0);
});

test("an accepted alternative completes the drill and is shown as typed", async ({
  page,
}) => {
  const s = snippet("drill.gotchas.deep-copy");
  await openUnit(page, s.id);
  await focusEditor(page);
  const alt = s.alternatives![0]!;
  const info = await typeSnippet(page, planAnswer(s, alt, "leetcode"));
  expect(info.complete).toBe(true);
  expect(info.errors).toBe(0);
  await expect(page.getByTestId("result-form")).toHaveText("alternative 1");
  await expect(page.getByTestId("result-form-code")).toHaveCount(2);
  expect((await lastAttempt(page, s.id)).alt).toBe(1);
});

test("the ghost follows the alternative being typed", async ({ page }) => {
  const s = snippet("drill.gotchas.comprehension-to-map");
  await openUnit(page, s.id, "&fade=0");
  await focusEditor(page);
  // both answers start "lengths = list(map(l"; "a" leaves only the lambda one
  await page.keyboard.type("lengths = list(map(la");
  expect(await sessionAlt(page)).toBe(1);
  await expect(page.locator(".mmt-ghost-underlay .view-lines")).toContainText(
    "lambda w: len(w)",
  );
});

test("predict the output: type the literal, never shown before typing", async ({
  page,
}) => {
  const s = snippet("drill.gotchas.floor-negative");
  await openUnit(page, s.id);
  await expect(page.getByTestId("prompt-code")).toContainText("-7 // 2");
  await expect(page.getByTestId("prompt-expected")).toHaveCount(0);
  await focusEditor(page);
  const info = await typeSnippet(page, planAnswer(s, s.target, "leetcode"));
  expect(info.complete).toBe(true);
  await expect(page.getByTestId("result-expected")).toHaveText("→ -4");
});

test("either quote style is accepted (and can be switched off)", async ({
  page,
  request,
}) => {
  // a short unit whose first string literal can take either quote
  const s = scratchIndex().snippets.find(
    (u) =>
      u.kind !== "drill" &&
      u.prefill === "" &&
      u.typedLines <= 3 &&
      quoteSwaps(u.target).length > 0,
  )!;
  const q = quoteSwaps(s.target)[0]!;
  const other = s.target[q.open] === '"' ? "'" : '"';
  const flipped =
    s.target.slice(0, q.open) +
    other +
    s.target.slice(q.open + 1, q.close) +
    other +
    s.target.slice(q.close + 1);
  await openUnit(page, s.id, "&fade=0");
  await focusEditor(page);
  const info = await typeSnippet(page, planAnswer(s, flipped, "leetcode"));
  expect(info.complete, info.doc).toBe(true);
  expect(info.errors).toBe(0);

  await resetUser(request, { settings: { drills: { eitherQuotes: false } } });
  await openUnit(page, s.id, "&fade=0");
  await focusEditor(page);
  await page.keyboard.type(flipped.slice(0, q.open + 1));
  const errors = await page.evaluate(
    () =>
      (
        window as unknown as {
          __mmt: { session: { liveState: { errors: number } } };
        }
      ).__mmt.session.liveState.errors,
  );
  expect(errors).toBe(1);
});

test("reveal answer (Ctrl+'): shown, rated as not clean", async ({ page }) => {
  const s = snippet("drill.gotchas.shared-rows");
  await openUnit(page, s.id);
  await focusEditor(page);
  await page.keyboard.press("Control+'");
  // the hidden answer's ghost becomes visible
  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean(
          (
            window as unknown as {
              __mmt: { session: { revealedAnswer: boolean } };
            }
          ).__mmt.session.revealedAnswer,
        ),
      ),
    )
    .toBe(true);
  await expect(
    page.locator(".mmt-ghost-underlay .mmt-ghost-revealed").first(),
  ).toBeVisible();
  const info = await typeSnippet(page, planAnswer(s, s.target, "leetcode"));
  expect(info.complete).toBe(true);
  await expect(page.getByTestId("result-revealed")).toBeVisible();
  expect((await lastAttempt(page, s.id)).revealed).toBe(true);
});

test("ordinary snippets record no time to first key", async ({ page }) => {
  const s = scratchIndex().snippets.find(
    (u) => u.kind === "idiom" && u.typedLines <= 4,
  )!;
  await openUnit(page, s.id, "&fade=0");
  await focusEditor(page);
  await typeSnippet(page, planAnswer(s, s.target, "leetcode"));
  const a = await lastAttempt(page, s.id);
  expect(a.firstKeyMs).toBeUndefined();
});
