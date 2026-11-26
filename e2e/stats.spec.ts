/**
 * M6: the stats page (§7.3). The e2e history holds whatever earlier specs
 * recorded plus the fixture history, so the expected numbers are worked out
 * here from GET /api/attempts directly (not with the app's own functions).
 */
import { expect, test, type APIRequestContext } from "@playwright/test";
import type { AttemptRecord } from "../app/src/data/schema.ts";
import { H2, query, resetUser, seedHistory } from "./practice-helpers.ts";

const DAY = 24 * 60 * 60 * 1000;

async function history(request: APIRequestContext): Promise<AttemptRecord[]> {
  const res = await request.get("/api/attempts");
  return ((await res.json()) as { attempts: AttemptRecord[] }).attempts;
}

const localDay = (t: string | number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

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

test("totals for the last 30 days and for all time", async ({
  page,
  request,
}) => {
  const all = await history(request);
  const now = Date.now();
  const recent = all.filter((a) => Date.parse(a.finishedAt) >= now - 30 * DAY);
  await page.goto("/stats");
  await expect(page.getByTestId("stat-attempts")).toHaveText(
    String(recent.length),
  );
  await expect(page.getByTestId("stat-completed")).toHaveText(
    String(recent.filter((a) => a.completed).length),
  );
  await expect(page.getByTestId("stat-snippets")).toHaveText(
    String(new Set(recent.map((a) => a.snippetId)).size),
  );
  await expect(page.getByTestId("stat-days")).toHaveText(
    String(new Set(recent.map((a) => localDay(a.finishedAt))).size),
  );
  await expect(page.getByTestId("stat-chars")).toHaveText(
    recent.reduce((n, a) => n + a.effectiveChars, 0).toLocaleString("en"),
  );

  await page.locator('[data-range="all"]').click();
  expect(query(page).get("range")).toBe("all");
  await expect(page.getByTestId("stat-attempts")).toHaveText(
    String(all.length),
  );
  // the fixture history goes back 40 days: "all" counts more than 30 days
  expect(all.length).toBeGreaterThan(recent.length);
});

test("practice calendar: today's attempts, a tooltip, and the table view", async ({
  page,
  request,
}) => {
  const all = await history(request);
  const today = localDay(Date.now());
  const todays = all.filter((a) => localDay(a.finishedAt) === today).length;
  await page.goto("/stats");
  const cell = page.locator(`[data-day="${today}"]`);
  await expect(cell).toHaveAttribute("data-count", String(todays));
  await cell.hover();
  await expect(page.getByTestId("chart-tooltip")).toContainText(
    `${today}: ${todays} attempt`,
  );
  // four days ago: one fixture attempt (h1)
  const four = localDay(Date.now() - 4 * DAY);
  await expect(page.locator(`[data-day="${four}"]`)).not.toHaveAttribute(
    "data-count",
    "0",
  );

  await page.getByTestId("chart-calendar-table-toggle").click();
  await expect(
    page.getByTestId("chart-calendar").locator("tbody tr"),
  ).toHaveCount(
    new Set(
      all
        .filter((a) => Date.parse(a.finishedAt) > Date.now() - 26 * 7 * DAY)
        .map((a) => localDay(a.finishedAt)),
    ).size,
  );
});

test("speed and accuracy over time: one point per day, hover shows the value", async ({
  page,
  request,
}) => {
  const all = await history(request);
  const days = new Set(
    all
      .filter(
        (a) => a.completed && Date.parse(a.finishedAt) >= Date.now() - 30 * DAY,
      )
      .map((a) => localDay(a.finishedAt)),
  );
  await page.goto("/stats");
  const chart = page.getByTestId("chart-cpm");
  await expect(chart.locator("[data-point]")).toHaveCount(days.size);
  await chart.locator("[data-point]").last().hover();
  // the last point is the latest day
  await expect(page.getByTestId("chart-tooltip")).toContainText(
    `${[...days].sort().at(-1)!}:`,
  );
  await page.getByTestId("chart-accuracy-table-toggle").click();
  await expect(
    page.getByTestId("chart-accuracy").locator("tbody tr"),
  ).toHaveCount(days.size);
});

test("mastery by category, most-missed characters, weakest snippets, recent attempts", async ({
  page,
  request,
}) => {
  const all = await history(request);
  await page.goto("/stats?range=all");

  // every category with snippets has a bar; the fixtures are algorithms
  await expect(
    page.getByTestId("chart-mastery").locator('[data-row="algorithm"]'),
  ).toBeVisible();

  // the fixture errors expected "a"
  await expect(
    page.getByTestId("chart-missed").locator('[data-rank="a"]'),
  ).toBeVisible();

  // weakest: h2 is listed (declining, 70% last, hints), and "practise these" starts them
  const weak = page.getByTestId("stats-weakest");
  await expect(weak.locator(`[data-weak="${H2}"]`)).toBeVisible();
  const listed = await weak
    .locator("[data-weak]")
    .evaluateAll((els) => els.map((e) => e.getAttribute("data-weak")!));
  await page.getByTestId("practise-weakest").click();
  await expect(page.getByTestId("page-practice")).toBeVisible();
  expect(query(page).get("ids")).toBe(listed.join(","));
  expect(query(page).get("sort")).toBe("weakest");

  // recent attempts: the newest first
  await page.goto("/stats");
  const newest = [...all].sort((a, b) =>
    b.finishedAt.localeCompare(a.finishedAt),
  )[0]!;
  await expect(
    page.getByTestId("stats-recent").locator("[data-attempt]").first(),
  ).toHaveAttribute("data-attempt", newest.id);
});
