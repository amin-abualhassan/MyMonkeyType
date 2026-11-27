/**
 * M6: the library (§7.2): the table shows each snippet's numbers, sorts by
 * every column, shares the filters (URL), previews a snippet (code, prompt,
 * notes, stats, VS Code link), marks it, and starts practice for one
 * snippet or a selection.
 */
import { expect, test, type Page } from "@playwright/test";
import {
  H1,
  H2,
  H3,
  H4,
  query,
  resetUser,
  seedHistory,
  snippet,
  userOnDisk,
  waitForEditor,
} from "./practice-helpers.ts";

const SCOPE = "path=algorithms/e2e-hist";

test.beforeEach(async ({ page, request }) => {
  await seedHistory(request);
  await resetUser(request);
  // React warnings (e.g. duplicate keys) and page errors fail the test
  const problems: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(m.text());
  });
  page.on("pageerror", (e) => problems.push(e.message));
  (page as unknown as { problems: string[] }).problems = problems;
});

test.afterEach(({ page }) => {
  expect((page as unknown as { problems: string[] }).problems).toEqual([]);
});

async function library(page: Page, q = SCOPE) {
  await page.goto(`/library?${q}`);
  await expect(page.getByTestId("library-table")).toBeVisible();
}

const rows = (page: Page) =>
  page
    .locator("[data-row]")
    .evaluateAll((els) => els.map((e) => e.getAttribute("data-row")!));

const cells = (page: Page, id: string) =>
  page
    .locator(`[data-row="${id}"] td`)
    .evaluateAll((tds) => tds.slice(1).map((t) => t.textContent!.trim()));

test("the table shows each snippet's numbers", async ({ page }) => {
  await library(page);
  await expect(page.getByTestId("snippet-count")).toContainText("4 of ");
  expect(await rows(page)).toEqual([H1, H2, H3, H4]);
  // title, kind, difficulty, mastered, attempts, best cpm, best acc, last practised
  // (then the Phase 2 card columns, shown by default at the user's request)
  expect(await cells(page, H1)).toEqual([
    snippet(H1).title,
    "algorithm",
    "medium",
    "0",
    "3",
    "240",
    "100%",
    "2 days ago",
    // Phase 2 card columns (on by default since 2026-11-27): card, due, recall
    "learning",
    "–",
    "–",
  ]);
  expect(await cells(page, H2)).toEqual([
    snippet(H2).title,
    "algorithm",
    "easy",
    "–",
    "3",
    "300",
    "85%",
    "20 days ago",
    // Phase 2 card columns (on by default since 2026-11-27): card, due, recall
    "learning",
    "–",
    "–",
  ]);
  expect(await cells(page, H4)).toEqual([
    snippet(H4).title,
    "algorithm",
    "hard",
    "–",
    "0",
    "–",
    "–",
    "never",
    // Phase 2 card columns (on by default since 2026-11-27): card, due, recall
    "new",
    "–",
    "–",
  ]);
});

const SORTS: { col: string; asc: string[]; desc: string[] }[] = [
  // titles: h1 Delta, h2 Alpha, h3 Charlie, h4 Bravo
  { col: "title", asc: [H2, H4, H3, H1], desc: [H1, H3, H4, H2] },
  { col: "difficulty", asc: [H2, H1, H3, H4], desc: [H3, H4, H1, H2] },
  { col: "mastery", asc: [H4, H2, H3, H1], desc: [H1, H2, H3, H4] },
  { col: "attempts", asc: [H4, H3, H1, H2], desc: [H1, H2, H3, H4] },
  { col: "cpm", asc: [H4, H3, H1, H2], desc: [H2, H1, H3, H4] },
  { col: "accuracy", asc: [H4, H2, H3, H1], desc: [H1, H3, H2, H4] },
  { col: "last", asc: [H4, H3, H2, H1], desc: [H1, H2, H3, H4] },
];

for (const s of SORTS) {
  test(`sort by ${s.col}: ascending, descending, off`, async ({ page }) => {
    await library(page);
    const head = page.locator(`[data-sort="${s.col}"]`);
    await head.click();
    await expect.poll(() => rows(page)).toEqual(s.asc);
    expect(query(page).get("col")).toBe(s.col);
    await head.click();
    await expect.poll(() => rows(page)).toEqual(s.desc);
    expect(query(page).get("dir")).toBe("desc");
    // the URL brings the sort back
    await library(page, query(page).toString());
    await expect.poll(() => rows(page)).toEqual(s.desc);
    await page.locator(`[data-sort="${s.col}"]`).click();
    await expect.poll(() => rows(page)).toEqual([H1, H2, H3, H4]);
    expect(query(page).has("col")).toBe(false);
  });
}

test("filters and search share the practice filters and the URL", async ({
  page,
}) => {
  await library(page);
  await page.getByTestId("library-filters-toggle").click();
  await page
    .getByTestId("library-filters")
    .getByTestId("filter-difficulty")
    .locator('[data-chip="hard"]')
    .click();
  await expect.poll(() => rows(page)).toEqual([H3, H4]);
  expect(query(page).get("diff")).toBe("hard");
  await expect(page.getByTestId("library-filters-toggle")).toContainText(
    "filters (2)",
  );
  await page.getByTestId("library-filters-clear").click();
  await expect.poll(() => rows(page)).not.toEqual([H3, H4]);

  await library(page);
  await page.getByTestId("library-search").fill("zebra_count");
  await expect.poll(() => rows(page)).toEqual([H2]);
  expect(query(page).get("q")).toBe("zebra_count");
});

test("preview: code, prompt, notes, stats and the VS Code link", async ({
  page,
}) => {
  await library(page);
  await page.locator(`[data-row="${H1}"] td`).nth(1).click();
  const p = page.getByTestId("library-preview");
  await expect(p.getByTestId("preview-title")).toHaveText(snippet(H1).title);
  await expect(p.getByTestId("preview-prompt")).toHaveText(
    "Return the sum of two numbers.",
  );
  await expect(p.getByTestId("preview-notes")).toContainText("Delta note.");
  await expect(p.getByTestId("preview-code")).toContainText("def add(a, b):");
  // syntax-coloured with the theme's rules: "def" is a keyword, in main
  // (straight after load: no editor has been created on this page)
  await expect(
    p.locator('[data-testid="preview-code"] [data-token^="keyword"]').first(),
  ).toHaveCSS("color", "rgb(226, 183, 20)");
  await expect(p.getByTestId("preview-stats")).toContainText("3 attempts");
  await expect(p.getByTestId("preview-stats")).toContainText("fade 0 mastered");
  const s = snippet(H1);
  await expect(p.getByTestId("preview-vscode")).toHaveAttribute(
    "href",
    new RegExp(
      `^vscode://file/.+/algorithms/e2e-hist/e2e_h1[.]py:${s.startLine}$`,
    ),
  );
  expect(query(page).get("sel")).toBe(H1);

  await p.getByTestId("preview-practise").click();
  await waitForEditor(page);
  await expect(page.getByTestId("snippet-title")).toHaveText(s.title);
});

test("star, flag and hide from the preview", async ({ page }) => {
  await library(page, `${SCOPE}&sel=${H3}`);
  const p = page.getByTestId("library-preview");
  await p.getByTestId("preview-star").click();
  await p.getByTestId("preview-flag").click();
  await expect.poll(() => userOnDisk().stars).toEqual([H3]);
  await expect.poll(() => userOnDisk().flags).toEqual([H3]);
  await expect(page.locator(`[data-row="${H3}"]`)).toContainText("★⚑");

  await p.getByTestId("preview-hide").click();
  await expect.poll(() => userOnDisk().hidden).toEqual([H3]);
  // hidden snippets leave the table until you ask for them
  await expect.poll(() => rows(page)).toEqual([H1, H2, H4]);
  await page.getByTestId("show-hidden").click();
  await expect.poll(() => rows(page)).toEqual([H1, H2, H3, H4]);
  await expect(page.locator(`[data-row="${H3}"]`)).toContainText("hidden");
  await p.getByTestId("preview-hide").click();
  await expect.poll(() => userOnDisk().hidden).toEqual([]);
});

test("practise a selection", async ({ page }) => {
  await library(page);
  await page.locator(`[data-select="${H3}"]`).check();
  await page.locator(`[data-select="${H1}"]`).check();
  await expect(page.getByTestId("selection-count")).toHaveText("2 selected");
  await page.getByTestId("practise-selection").click();
  await waitForEditor(page);
  expect(query(page).get("ids")).toBe(`${H3},${H1}`);
  await expect(page.getByTestId("run-progress")).toHaveText("1 / 2");

  // select all shown
  await library(page, `${SCOPE}&diff=hard`);
  await page.getByTestId("select-all").check();
  await expect(page.getByTestId("selection-count")).toHaveText("2 selected");
  await page.getByTestId("select-all").uncheck();
  await expect(page.getByTestId("selection-count")).toHaveCount(0);
});
