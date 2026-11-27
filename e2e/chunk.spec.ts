/**
 * P2-2 chunk practice end to end: a normal attempt → results → "practise
 * worst lines" → a chunk (everything else locked) → repeat until 3 clean in a
 * row → done; "select lines…" on the results; the library preview's drag
 * selection; recording (mode, lines) with mastery left alone; the "has
 * struggling lines" filter.
 *
 * Uses a real content snippet (not the M4 fixtures, whose hand-worked
 * history other specs rely on).
 */
import { expect, test, type Page } from "@playwright/test";
import type { AttemptRecord } from "../app/src/data/schema.ts";
import {
  layoutInfo,
  sessionGapSpecs,
  typeGaps,
  waitForSession,
} from "./gaps.ts";
import {
  H1,
  fixtureHistory,
  openSetup,
  previewIds,
  resetUser,
  snippet,
  waitForEditor,
} from "./practice-helpers.ts";
import { plan, typeSnippet } from "./typing.ts";

const ID = "algo.graph.bipartite";

async function attempts(page: Page): Promise<AttemptRecord[]> {
  const res = await page.request.get("/api/attempts");
  return ((await res.json()) as { attempts: AttemptRecord[] }).attempts;
}

/** Target lines [a, b] as a chunk types them (blank edge lines dropped). */
function chunkText(target: string, a: number, b: number): string {
  const lines = target.split("\n").slice(a, b + 1);
  while (lines.length && lines[0]!.trim() === "") lines.shift();
  while (lines.length && lines[lines.length - 1]!.trim() === "") lines.pop();
  return lines.join("\n");
}

/** Types the chunk on screen (planner, leetcode preset) and waits for the results. */
async function typeChunk(page: Page, baselineErrors = 0): Promise<void> {
  await waitForSession(page);
  const specs = await sessionGapSpecs(page);
  expect(specs).toHaveLength(1);
  const info = await typeGaps(page, specs, "leetcode", {
    src: "app",
    baselineErrors,
  });
  expect(info.done).toBe(true);
  await expect(page.getByTestId("attempt-result")).toBeVisible();
}

test.beforeEach(async ({ request }) => {
  await resetUser(request);
});

test("results → practise worst lines → repeat until 3 clean → done", async ({
  page,
}) => {
  const s = snippet(ID);
  const before = (await attempts(page)).filter((a) => a.snippetId === ID);
  await page.goto(`/?snippet=${ID}&preset=leetcode&mode=strict&fade=0`);
  await waitForEditor(page);
  const info = await typeSnippet(page, plan(s, "leetcode"));
  expect(info.complete).toBe(true);
  await expect(page.getByTestId("attempt-result")).toBeVisible();

  await page.getByTestId("btn-worst-lines").click();
  await expect(page).toHaveURL(/pmode=chunk/);
  const chunk = new URL(page.url()).searchParams.get("chunk")!;
  expect(chunk).toMatch(/^\d+-\d+$/);
  const [first, last] = chunk.split("-").map(Number) as [number, number];
  expect(last - first + 1).toBeGreaterThanOrEqual(3);

  // the whole snippet is in the editor; the chunk's lines are the one gap
  await waitForSession(page);
  const specs = await sessionGapSpecs(page);
  expect(specs[0]!.target).toBe(chunkText(s.target, first - 1, last - 1));

  for (let round = 1; round <= 3; round++) {
    await typeChunk(page);
    await expect(page.getByTestId("result-chunk")).toHaveText(
      `chunk: lines ${first}–${last}`,
    );
    await expect(page.getByTestId("result-clean")).toHaveText(
      `clean in a row: ${round} / 3`,
    );
    await page.getByTestId("btn-next").click();
    if (round < 3) {
      await expect(page.getByTestId("run-progress")).toContainText(
        `${round}/3 clean`,
      );
    }
  }
  await expect(page.getByTestId("run-done")).toBeVisible();

  // recorded as chunk attempts with their lines; mastery from whole attempts only
  const mine = (await attempts(page)).filter((a) => a.snippetId === ID);
  const chunks = mine.filter((a) => a.mode === "chunk");
  expect(chunks.length - before.filter((a) => a.mode === "chunk").length).toBe(
    3,
  );
  for (const c of chunks.slice(-3))
    expect(c.chunk).toEqual({ startLine: first - 1, endLine: last - 1 });
});

test("a chunk attempt that isn't clean resets the streak", async ({ page }) => {
  await page.goto(
    `/?ids=${ID}&size=all&pmode=chunk&chunk=6-9&clean=2&preset=leetcode&mode=strict&fade=0`,
  );
  await waitForSession(page);
  // a hint makes an attempt not clean (one slip in ~100 keys would still be 98%+)
  await page.keyboard.press("Control+;");
  await typeChunk(page);
  await expect(page.getByTestId("result-clean")).toHaveText(
    "clean in a row: 0 / 2",
  );
  await page.getByTestId("btn-next").click();
  await expect(page.getByTestId("run-progress")).toContainText("0/2 clean");
  await typeChunk(page);
  await expect(page.getByTestId("result-clean")).toHaveText(
    "clean in a row: 1 / 2",
  );
});

test("select lines… on the results practises exactly those lines", async ({
  page,
}) => {
  const s = snippet(ID);
  await page.goto(`/?snippet=${ID}&preset=leetcode&mode=strict&fade=0`);
  await waitForEditor(page);
  await typeSnippet(page, plan(s, "leetcode"));
  await page.getByTestId("btn-select-lines").click();
  const lines = page.locator("[data-testid=heatmap] [data-line]");
  await lines.nth(5).hover();
  await page.mouse.down();
  await lines.nth(8).hover();
  await page.mouse.up();
  await expect(page.getByTestId("btn-practise-selection")).toHaveText(
    "practise lines 6–9",
  );
  await page.getByTestId("btn-practise-selection").click();
  await expect(page).toHaveURL(/chunk=6-9/);
  await waitForSession(page);
  const specs = await sessionGapSpecs(page);
  expect(specs[0]!.target).toBe(chunkText(s.target, 5, 8));
});

test("library: drag over lines, then practise selection", async ({ page }) => {
  const s = snippet(ID);
  await page.goto(`/library?sel=${ID}`);
  const code = page.getByTestId("preview-code");
  await expect(code).toBeVisible();
  const lines = code.locator("[data-line]");
  await lines.nth(3).hover();
  await page.mouse.down();
  await lines.nth(5).hover();
  await page.mouse.up();
  await expect(page.getByTestId("preview-practise-selection")).toHaveText(
    "practise selection (4–6)",
  );
  await page.getByTestId("preview-practise-selection").click();
  await expect(page).toHaveURL(/pmode=chunk/);
  await waitForSession(page);
  const specs = await sessionGapSpecs(page);
  expect(specs[0]!.target).toBe(chunkText(s.target, 3, 5));
  const info = await typeGaps(page, specs, "leetcode", { src: "app" });
  expect(info.done).toBe(true);
  const after = await layoutInfo(page, "app");
  expect(after.errors).toBe(0);
});

test("the chunks filter: has struggling lines", async ({ page, request }) => {
  // a recent slip on a line of prim (real content no other spec practises)
  const base = fixtureHistory(Date.now()).find((a) => a.snippetId === H1)!;
  const slip: AttemptRecord = {
    ...base,
    id: "e2e-chunk-prim-slip",
    snippetId: "algo.graph.prim",
    contentHash: snippet("algo.graph.prim").hash,
    finishedAt: new Date().toISOString(),
    errors: [{ line: 2, col: 4, expected: "x", typed: "y", at: 10 }],
  };
  const res = await request.post("/api/attempts", { data: slip });
  expect(res.ok()).toBe(true);
  await openSetup(
    page,
    "ids=algo.graph.prim,algo.graph.kruskal&size=all&struggling=yes",
  );
  await expect(page.locator("[data-preview]").first()).toBeVisible();
  expect(await previewIds(page)).toEqual(["algo.graph.prim"]);
});
