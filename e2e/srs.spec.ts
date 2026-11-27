/**
 * P2-5 spaced repetition end to end: cards derived from a seeded history
 * (a ladder to mastery at fade 2 = review), the new filters and sorts in the
 * setup drawer and the library, the library's card columns and card drawer
 * (review log; reset, bury, suspend, unsuspend, forget mastery, each undone),
 * and the Stats panel.
 *
 * Uses real content snippets (not the M4 fixtures, see chunk.spec.ts).
 */
import { expect, test, type APIRequestContext } from "@playwright/test";
import type { AttemptRecord } from "../app/src/data/schema.ts";
import {
  fixtureHistory,
  H1,
  openSetup,
  previewIds,
  resetUser,
  snippet,
} from "./practice-helpers.ts";

const DUE = "algo.math.sieve"; // mastered 20 days ago: overdue now
const FRESH = "algo.math.fast-power"; // mastered just now: due later
const LEARNING = "algo.search.quickselect"; // practised, not mastered
const DAY = 86_400_000;

/** The mastery ladder (fade 0, 0, 1, 1, 2, 2), ending `daysAgo` days ago. */
async function ladder(
  request: APIRequestContext,
  id: string,
  daysAgo: number,
  steps = 6,
): Promise<void> {
  const base = fixtureHistory(Date.now()).find((a) => a.snippetId === H1)!;
  const s = snippet(id);
  for (let i = 0; i < steps; i++) {
    const t = Date.now() - daysAgo * DAY - (steps - i) * 3_600_000;
    const a: AttemptRecord = {
      ...base,
      id: `e2e-srs-${id}-${daysAgo}-${i}`,
      snippetId: id,
      contentHash: s.hash,
      fadeLevel: [0, 0, 1, 1, 2, 2][i]!,
      accuracy: 1,
      finishedAt: new Date(t).toISOString(),
      startedAt: new Date(t - 10_000).toISOString(),
      errors: [],
      hints: [],
    };
    const res = await request.post("/api/attempts", { data: a });
    expect(res.ok()).toBe(true);
  }
}

test.beforeEach(async ({ request }) => {
  await resetUser(request);
  await ladder(request, DUE, 20);
  await ladder(request, FRESH, 0);
  await ladder(request, LEARNING, 3, 2);
});

const SCOPE = `ids=${DUE},${FRESH},${LEARNING}&size=all`;

test("filters: card state, due now; sorts: due first", async ({ page }) => {
  await openSetup(page, `${SCOPE}&srstate=review`);
  expect((await previewIds(page)).sort()).toEqual([DUE, FRESH].sort());
  await openSetup(page, `${SCOPE}&srstate=learning`);
  expect(await previewIds(page)).toEqual([LEARNING]);
  await openSetup(page, `${SCOPE}&due=now`);
  expect(await previewIds(page)).toEqual([DUE]);
  await openSetup(page, `${SCOPE}&due=overdue3`);
  expect(await previewIds(page)).toEqual([DUE]);
  await openSetup(page, `${SCOPE}&retr=-95`);
  expect(await previewIds(page)).toEqual([DUE]);
  await openSetup(page, `${SCOPE}&sort=due`);
  expect((await previewIds(page)).slice(0, 2)).toEqual([DUE, FRESH]);
  await openSetup(page, `${SCOPE}&sort=retrievability`);
  expect((await previewIds(page))[0]).toBe(DUE);
});

test("library: card columns and the card drawer's actions, each undone", async ({
  page,
}) => {
  await page.goto(`/library?${SCOPE}`);
  // the card columns show by default; you can switch them off (remembered)
  // and on again
  const toggle = page.getByTestId("toggle-card-columns");
  await expect(toggle).toHaveText("card columns on");
  await expect(page.locator("[data-card-state]").first()).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveText("card columns off");
  await expect(page.locator("[data-card-state]")).toHaveCount(0);
  await expect
    .poll(async () => {
      const u = (await (await page.request.get("/api/user")).json()) as {
        settings: Record<string, unknown>;
      };
      return u.settings["libraryCardColumns"];
    })
    .toBe(false);
  await page.reload();
  await expect(toggle).toHaveText("card columns off");
  await toggle.click();
  await expect(toggle).toHaveText("card columns on");
  const state = (id: string) =>
    page.locator(`[data-row="${id}"] [data-card-state]`);
  await expect(state(DUE)).toHaveText("review");
  await expect(state(LEARNING)).toHaveText("learning");
  await expect(page.locator(`[data-row="${DUE}"]`)).toContainText("overdue");

  await page.locator(`[data-row="${DUE}"] td`).nth(1).click();
  await page.getByTestId("preview-card").click();
  const drawer = page.getByTestId("card-drawer");
  await expect(drawer).toBeVisible();
  await expect(page.getByTestId("card-state")).toHaveText("review");
  await expect(page.getByTestId("card-log").locator("tr")).toHaveCount(1);

  const act = async (button: string, expected: string) => {
    await page.getByTestId(button).click();
    await expect(page.getByTestId("card-state")).toHaveText(expected);
  };
  const undoLast = async (expected: string) => {
    await page.getByTestId("card-undo").first().click();
    await expect(page.getByTestId("card-state")).toHaveText(expected);
  };
  await act("card-bury", "buried");
  await undoLast("review");
  await act("card-suspend", "suspended");
  await act("card-unsuspend", "review");
  await undoLast("suspended");
  await undoLast("review");
  await act("card-reset", "new");
  await expect(page.getByTestId("card-log")).toContainText("no reviews yet");
  await undoLast("review");
  await act("card-forget", "new");
  await undoLast("review");
  // the events are in user.json while they stand
  await act("card-bury", "buried");
  const user = await (await page.request.get("/api/user")).json();
  expect(
    (user.srEvents as { type: string; cardId: string }[]).map((e) => [
      e.type,
      e.cardId,
    ]),
  ).toEqual([["bury", DUE]]);
  // and the library column follows
  await page.keyboard.press("Escape");
  await expect(state(DUE)).toHaveText("buried");
});

test("library: sort by due and by recall", async ({ page }) => {
  await page.goto(`/library?${SCOPE}&col=due`);
  const rows = page.locator("[data-row]");
  await expect(rows.first()).toHaveAttribute("data-row", DUE);
  await page.goto(`/library?${SCOPE}&col=retr`);
  await expect(rows.first()).toHaveAttribute("data-row", DUE);
});

test("stats: forecast, card states and true retention", async ({ page }) => {
  await page.goto("/stats");
  await expect(page.getByTestId("stats-sr")).toBeVisible();
  const review = Number(
    await page
      .getByTestId("stats-card-states")
      .locator("[data-state=review]")
      .textContent(),
  );
  expect(review).toBeGreaterThanOrEqual(2);
  // today's bar holds the overdue card
  const dueToday = Number(
    await page.locator("[data-forecast='0']").getAttribute("data-due"),
  );
  expect(dueToday).toBeGreaterThanOrEqual(1);
  await expect(page.getByTestId("stats-retention")).toContainText("reviews");
});

test("library: the card columns fit a 1366 px window without scrolling sideways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 746 });
  await page.goto("/library");
  await expect(page.locator("[data-card-state]").first()).toBeVisible();
  const fit = await page.evaluate(() => {
    const t = document.querySelector("[data-testid=library-table]")!;
    return { table: t.scrollWidth, box: t.parentElement!.clientWidth };
  });
  expect(fit.table).toBeLessThanOrEqual(fit.box);
});
