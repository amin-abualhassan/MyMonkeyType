/**
 * Concept cards in the app (question track S3, S9): a new concept's learning
 * flow (notes and a worked example, a recognition question, a production
 * question) takes it into review; reviews rotate the question asked (never
 * the type of the last two). Uses the fixture concepts e2e.learn and
 * e2e.rotate (e2e/fixtures/content/questions/e2e/).
 */
import { expect, test, type Page } from "@playwright/test";
import type { QuestionAttempt } from "../app/src/data/question-schema.ts";
import { resetUser } from "./practice-helpers.ts";

const DAY = 86_400_000;

async function attemptsOf(
  page: Page,
  conceptId: string,
): Promise<QuestionAttempt[]> {
  const res = await page.request.get("/api/question-attempts");
  return (
    (await res.json()) as { attempts: QuestionAttempt[] }
  ).attempts.filter((a) => a.conceptId === conceptId);
}

async function answerAnything(page: Page): Promise<string> {
  const q = page.getByTestId("question");
  const type = (await q.getAttribute("data-type"))!;
  if (type === "choice" || type === "pattern") {
    await page.keyboard.press("1");
    await page.keyboard.press("Enter");
  } else if (type === "predict" || type === "trace") {
    await page.keyboard.type("0");
    await page.keyboard.press("Enter");
  } else if (type === "fill") {
    await page.keyboard.type("1");
    await page.keyboard.press("Control+Enter");
  } else if (type === "write" || type === "fix") {
    await page.locator("[data-testid=q-code] .monaco-editor").click();
    await page.keyboard.type("n = 0");
    await page.keyboard.press("Control+Enter");
  } else await page.keyboard.press("Control+Enter");
  await expect(page.getByTestId("q-feedback")).toBeVisible();
  return type;
}

test.beforeEach(async ({ request }) => {
  await resetUser(request);
});

test("learning a new concept: notes and a worked example, recognition, production, then it is in review", async ({
  page,
}) => {
  await page.goto("/?pmode=questions&qconcept=e2e.learn&size=1");
  const intro = page.getByTestId("q-intro");
  await expect(intro).toBeVisible();
  await expect(page.getByTestId("q-intro-notes")).toContainText(
    "returns 0 for an empty one",
  );
  await expect(page.getByTestId("q-intro-example")).toContainText(
    "total = sum(xs)",
  );
  await page.keyboard.press("Enter");

  // the recognition question (choice or predict, picked for this concept)
  const q = page.getByTestId("question");
  await expect(q).toBeVisible();
  const type = await q.getAttribute("data-type");
  expect(["choice", "predict"]).toContain(type);
  if (type === "choice") {
    const opts = page.locator("[data-testid^='q-option-']");
    for (let k = 0; k < (await opts.count()); k++) {
      if ((await opts.nth(k).innerText()).replace(/^\d+\s*/, "").trim() === "0")
        await page.keyboard.press(String(k + 1));
    }
    await page.keyboard.press("Enter");
  } else {
    await page.keyboard.type("13");
    await page.keyboard.press("Enter");
  }
  await expect(page.getByTestId("q-feedback")).toHaveAttribute(
    "data-ok",
    "true",
  );
  await page.keyboard.press("Enter");

  // the production question
  await expect(q).toHaveAttribute("data-type", "write");
  await page.locator("[data-testid=q-code] .monaco-editor").click();
  await page.keyboard.type("total = 0\nfor x in xs:\n");
  await page.keyboard.type("total += x");
  await page.keyboard.press("Control+Enter");
  await expect(page.getByTestId("q-feedback")).toHaveAttribute(
    "data-ok",
    "true",
  );
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("q-summary-right")).toHaveText("2");

  const recorded = await attemptsOf(page, "e2e.learn");
  expect(recorded.map((a) => a.phase)).toEqual(["recognition", "production"]);
  // in review now: nothing left to learn or introduce
  await page.goto("/?pmode=questions&qconcept=e2e.learn&qstate=new,learning");
  await expect(page.getByTestId("q-empty")).toBeVisible();
  await page.goto("/?pmode=questions&qconcept=e2e.learn&qstate=review");
  await expect(page.getByTestId("question")).toBeVisible();
});

test("reviews rotate: never the type (or question) of the concept's last two answers", async ({
  page,
  request,
}) => {
  const now = Date.now();
  const base = {
    v: 1,
    track: "question",
    kind: "answer",
    conceptId: "e2e.rotate",
    firstInputMs: 500,
    submitMs: 5000,
    answer: null,
    ok: true,
    verdict: "pass",
    reason: "Correct.",
    hints: 0,
    revealed: false,
    matchedStandard: null,
    sessionId: null,
  };
  const seed: [string, string, number, string][] = [
    ["c1", "choice", 12, "recognition"],
    ["w1", "write", 12, "production"],
    ["p1", "predict", 6, "review"],
  ];
  for (const [q, type, days, phase] of seed) {
    const at = new Date(
      now - days * DAY + (type === "write" ? 60_000 : 0),
    ).toISOString();
    const res = await request.post("/api/question-attempts", {
      data: {
        ...base,
        id: `seed-${q}-${now}`,
        questionId: `e2e.rotate.${q}`,
        type,
        startedAt: at,
        finishedAt: at,
        phase,
      },
    });
    expect(res.ok(), await res.text()).toBe(true);
  }
  const types = ["write", "predict"];
  const ids = ["e2e.rotate.w1", "e2e.rotate.p1"];
  for (let k = 0; k < 4; k++) {
    await page.goto("/?pmode=questions&qconcept=e2e.rotate&size=1");
    const q = page.getByTestId("question");
    await expect(q).toBeVisible();
    const id = (await q.getAttribute("data-question"))!;
    const type = await answerAnything(page);
    expect(
      types.slice(-2),
      `review ${k + 1} asked ${type} again`,
    ).not.toContain(type);
    expect(ids.slice(-2)).not.toContain(id);
    types.push(type);
    ids.push(id);
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("q-summary")).toBeVisible();
  }
  // every answer was recorded on the concept
  await expect
    .poll(async () => (await attemptsOf(page, "e2e.rotate")).length)
    .toBe(3 + 4);
});
