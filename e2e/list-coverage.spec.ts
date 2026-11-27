/**
 * P2-7 list coverage: the Stats panel (in the library, practised, mastered
 * per list) and the Library strip (a list × practised / not yet filter).
 */
import { expect, test } from "@playwright/test";
import { query, resetUser } from "./practice-helpers.ts";

test.beforeEach(async ({ request }) => {
  await resetUser(request);
});

test("Stats: coverage per list", async ({ page }) => {
  await page.goto("/stats");
  const panel = page.getByTestId("stats-coverage");
  await expect(panel).toBeVisible();
  for (const [list, n] of [
    ["neetcode-150", 150],
    ["blind-75", 75],
    ["grind-75", 75],
  ] as const) {
    const row = panel.locator(`[data-list="${list}"]`);
    await expect(row).toContainText(`${n}/${n}`);
    await expect(row.locator("[data-practised]")).toContainText(`/${n} ·`);
  }
  await page.getByTestId("coverage-todo-blind-75").click();
  await expect(page.getByTestId("page-library")).toBeVisible();
  expect(query(page).get("src")).toBe("blind-75");
  expect(query(page).get("practised")).toBe("never");
});

test("Library: a list's problems not practised yet, then the practised ones", async ({
  page,
}) => {
  await page.goto("/library");
  const rows = page.locator("[data-row]");
  await expect(rows.first()).toBeVisible();
  const all = await rows.count();
  const strip = page.getByTestId("library-coverage");
  await strip
    .locator('[data-list="neetcode-150"] [data-action="todo"]')
    .click();
  await expect.poll(() => query(page).get("src")).toBe("neetcode-150");
  expect(query(page).get("practised")).toBe("never");
  // the list's problems only (a file with several items gives several rows)
  await expect.poll(() => rows.count()).toBeLessThan(all);
  expect(await rows.count()).toBeGreaterThanOrEqual(150);
  await expect(rows.filter({ hasText: "Two Sum" }).first()).toBeVisible();
  await strip
    .locator('[data-list="neetcode-150"] [data-action="done"]')
    .click();
  await expect.poll(() => query(page).get("practised")).toBe("practised");
});
