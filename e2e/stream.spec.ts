/**
 * P2-4 sprints and symbol drills end to end: a timed and a counted sprint
 * (items advance on completion, no results in between; end screen;
 * attempts with mode "sprint" and one sprintId; the sprint summary in
 * user.json; the comparison with the previous sprint), a symbol drill built
 * from a history of misses, the Stats "weak symbols" panel, and the switch
 * from one item to the next under 100 ms.
 */
import { expect, test, type Page } from "@playwright/test";
import type { AttemptRecord, UserState } from "../app/src/data/schema.ts";
import { sessionGapSpecs, waitForSession } from "./gaps.ts";
import { PLANNER_PRESETS, planGaps } from "./planner.ts";
import { fixtureHistory, H1, resetUser, snippet } from "./practice-helpers.ts";
import { perform } from "./typing.ts";

async function sessionCount(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      (window as unknown as { __mmt: { sessionCount: number } }).__mmt
        .sessionCount,
  );
}

/** Types the item on screen, then waits for the next one (or the end screen). */
async function typeItem(page: Page): Promise<void> {
  const before = await sessionCount(page);
  const specs = await sessionGapSpecs(page);
  for (const keys of planGaps(specs, PLANNER_PRESETS.leetcode))
    await perform(page, keys);
  await page.waitForFunction(
    (n) =>
      (window as unknown as { __mmt: { sessionCount: number } }).__mmt
        .sessionCount > n ||
      document.querySelector("[data-testid=stream-results]") !== null,
    before,
  );
}

async function attempts(page: Page): Promise<AttemptRecord[]> {
  const res = await page.request.get("/api/attempts");
  return ((await res.json()) as { attempts: AttemptRecord[] }).attempts;
}

async function user(page: Page): Promise<UserState> {
  return (await (await page.request.get("/api/user")).json()) as UserState;
}

test.beforeEach(async ({ request }) => {
  await resetUser(request);
});

test("a counted sprint: 10 items back to back, end screen, records", async ({
  page,
}) => {
  await page.goto(
    "/?pmode=sprint&stream=10&preset=leetcode&mode=strict&seed=3",
  );
  await expect(page.getByTestId("stream")).toBeVisible();
  await waitForSession(page);
  await expect(page.getByTestId("stream-clock")).toHaveText("0 / 10");
  const titles: string[] = [];
  for (let i = 0; i < 10; i++) {
    titles.push((await page.getByTestId("stream-title").textContent()) ?? "");
    const next = await page.getByTestId("stream-next").textContent();
    expect(next).toMatch(/^next: /);
    // no results screen between items
    await expect(page.getByTestId("attempt-result")).toHaveCount(0);
    await typeItem(page);
  }
  await expect(page.getByTestId("stream-results")).toBeVisible();
  await expect(page.getByTestId("stream-items")).toHaveText("10");
  await expect(page.getByTestId("stream-list").locator("li")).toHaveCount(10);
  // the default source: idioms and gotchas of at most 6 lines
  const all = await attempts(page);
  const items = all.filter((a) => a.mode === "sprint").slice(-10);
  expect(items).toHaveLength(10);
  const sprintId = items[0]!.sprintId!;
  expect(items.every((a) => a.sprintId === sprintId)).toBe(true);
  for (const a of items) {
    const s = snippet(a.snippetId);
    expect(["idiom", "gotcha"]).toContain(s.kind);
    expect(s.typedLines).toBeLessThanOrEqual(6);
  }
  const u = await user(page);
  const rec = (u.sprints ?? []).find(
    (r) => (r as { id: string }).id === sprintId,
  ) as { kind: string; items: number; mode: string } | undefined;
  expect(rec).toMatchObject({ kind: "sprint", items: 10, mode: "sprint" });

  // a second sprint of the same source compares with the first
  await page.getByTestId("stream-again").click();
  await waitForSession(page);
  for (let i = 0; i < 10; i++) await typeItem(page);
  await expect(page.getByTestId("stream-compare")).toContainText(
    "vs your previous 1",
  );
});

test("a timed sprint ends when its time is up", async ({ page }) => {
  await page.goto(
    "/?pmode=sprint&stream=15s&preset=leetcode&mode=strict&seed=4",
  );
  await waitForSession(page);
  await expect(page.getByTestId("stream-clock")).toHaveText("15s");
  const t0 = Date.now();
  await typeItem(page);
  let typed = 1;
  // the countdown runs from the first key (regression: it stayed at 15s
  // when React remounted the stream in development)
  await expect
    .poll(async () =>
      Number(
        ((await page.getByTestId("stream-clock").textContent()) ?? "").replace(
          "s",
          "",
        ),
      ),
    )
    .toBeLessThan(15);
  while (Date.now() - t0 < 30_000) {
    if (await page.getByTestId("stream-results").isVisible()) break;
    await typeItem(page);
    typed++;
  }
  await expect(page.getByTestId("stream-results")).toBeVisible();
  const items = Number(await page.getByTestId("stream-items").textContent());
  expect(items).toBeGreaterThanOrEqual(1);
  expect(items).toBeLessThanOrEqual(typed);
});

test("a symbol drill built from your misses, and the weak symbols panel", async ({
  page,
  request,
}) => {
  // a history of misses on "[" in a long real snippet (well over 500 characters typed)
  const base = fixtureHistory(Date.now()).find((a) => a.snippetId === H1)!;
  const s = snippet("algo.graph.floyd-warshall");
  const lines = s.target.split("\n");
  const at = lines
    .map((l, i) => [i, l.indexOf("[")] as const)
    .filter(([, c]) => c > 0);
  for (let k = 0; k < 4; k++) {
    const res = await request.post("/api/attempts", {
      data: {
        ...base,
        id: `e2e-drill-${k}`,
        snippetId: s.id,
        contentHash: s.hash,
        finishedAt: new Date(Date.now() - k * 60_000).toISOString(),
        errors: at.map(([line, col]) => ({
          line,
          col,
          expected: "[",
          typed: "(",
          at: 1,
        })),
      } satisfies AttemptRecord,
    });
    expect(res.ok()).toBe(true);
  }
  await page.goto("/stats");
  const row = page.locator("[data-testid=weak-table] tr[data-symbol='[']");
  await expect(row).toBeVisible();
  await expect(
    page.getByTestId("weak-keyboard").locator("[data-key='[']"),
  ).not.toHaveAttribute("data-heat", "0.00");

  await page.goto(
    "/?pmode=symbol-drill&stream=10&drillk=3&preset=leetcode&mode=strict",
  );
  await expect(page.getByTestId("stream")).toHaveAttribute(
    "data-mode",
    "symbol-drill",
  );
  await waitForSession(page);
  await expect(page.getByTestId("stream-note")).toHaveCount(0);
  const targets: string[] = [];
  for (let i = 0; i < 10; i++) {
    targets.push(
      await page.evaluate(
        () =>
          (window as unknown as { __mmt: { session: { targetText: string } } })
            .__mmt.session.targetText,
      ),
    );
    await typeItem(page);
  }
  expect(targets.some((t) => t.includes("["))).toBe(true);
  await expect(page.getByTestId("stream-results")).toBeVisible();
  const drills = (await attempts(page)).filter(
    (a) => a.mode === "symbol-drill",
  );
  expect(drills.length).toBeGreaterThanOrEqual(10);
  expect(drills.every((a) => a.drill && a.drill.text.length > 0)).toBe(true);
});

test("the next item is ready within 100 ms of finishing one", async ({
  page,
}) => {
  await page.goto(
    "/?pmode=sprint&stream=10&preset=leetcode&mode=strict&seed=8",
  );
  await waitForSession(page);
  await page.evaluate(() => {
    const w = window as unknown as { __lastKey: number };
    window.addEventListener(
      "keydown",
      () => {
        w.__lastKey = performance.now();
      },
      true,
    );
  });
  const gaps: number[] = [];
  for (let i = 0; i < 5; i++) {
    await typeItem(page);
    const g = await page.evaluate(() => {
      const w = window as unknown as {
        __lastKey: number;
        __mmt: { readyMs: number };
      };
      return w.__mmt.readyMs - w.__lastKey;
    });
    gaps.push(g);
  }
  console.log(`stream switch ms: ${gaps.map((g) => g.toFixed(1)).join(", ")}`);
  for (const g of gaps) expect(g).toBeLessThan(100);
});
