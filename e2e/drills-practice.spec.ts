/**
 * Phase 2.5 practice integration (D4, D5) end to end: the drill quick picks
 * (drawer and palette), drill sprints with prompt and setup, fill in the
 * blanks leaving drills out, the drill filters, Library → drill sets, the
 * Stats drill panel, "note a miss" (box, file, Settings list, delete) and a
 * Syntax drills recipe run on a seeded history.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import type { AttemptRecord } from "../app/src/data/schema.ts";
import { E2E_CONTENT_DIR } from "../playwright.config.ts";
import { sessionGapSpecs, typeGaps, waitForSession } from "./gaps.ts";
import { PLANNER_PRESETS, planGaps } from "./planner.ts";
import { perform } from "./typing.ts";
import {
  fixtureHistory,
  H1,
  openSetup,
  previewIds,
  resetUser,
  scratchIndex,
  sessionCount,
  snippet,
} from "./practice-helpers.ts";

const DAY = 86_400_000;

async function typeCurrent(page: Page): Promise<void> {
  await waitForSession(page);
  const specs = await sessionGapSpecs(page);
  const info = await typeGaps(page, specs, "leetcode", { src: "app" });
  expect(info.done).toBe(true);
}

async function attempts(page: Page): Promise<AttemptRecord[]> {
  const res = await page.request.get("/api/attempts");
  return ((await res.json()) as { attempts: AttemptRecord[] }).attempts;
}

const drills = () => scratchIndex().snippets.filter((s) => s.kind === "drill");

test.beforeEach(async ({ request }) => {
  await resetUser(request);
});

test("quick picks in the drawer: predict, fix, a drill set, re-solve", async ({
  page,
}) => {
  const d = await openSetup(page, "");
  const picks = d.getByTestId("drill-picks");
  await expect(picks).toBeVisible();
  await picks.locator('[data-quick="predict"]').click();
  await expect(page.getByTestId("setup-drawer")).toHaveCount(0);
  await expect(page.getByTestId("fade-level")).toContainText("fade 3 (auto)");
  const predictIds = new Set(
    drills()
      .filter((s) => s.drillType === "predict")
      .map((s) => s.title),
  );
  expect(
    predictIds.has((await page.getByTestId("snippet-title").textContent())!),
  ).toBe(true);

  const d2 = await openSetup(page, "");
  await d2.locator('[data-quick="fix"]').click();
  const fixTitles = new Set(
    drills()
      .filter((s) => s.drillType === "fix")
      .map((s) => s.title),
  );
  await expect(page.getByTestId("prompt-code")).toBeVisible();
  expect(
    fixTitles.has((await page.getByTestId("snippet-title").textContent())!),
  ).toBe(true);

  // a drill set: all of its items, in order
  const set = drills().filter((s) => s.fileId === "drill.gotchas");
  const d3 = await openSetup(page, "");
  await d3
    .locator('select[data-quick="drill-set"]')
    .selectOption("drill.gotchas");
  await expect(page.getByTestId("run-progress")).toHaveText(
    `1 / ${set.length}`,
  );
  await expect(page.getByTestId("snippet-title")).toHaveText(set[0]!.title);

  // re-solve from blank: a resolve variant, from memory
  const d4 = await openSetup(page, "");
  await d4.locator('[data-quick="resolve"]').click();
  await expect(page.getByTestId("fade-level")).toHaveText("fade 3");
  await expect(page.getByTestId("snippet-title")).toContainText("re-solve");
});

test("drill sprint: prompt and setup per item, items advance on their own", async ({
  page,
}) => {
  const d = await openSetup(page, "");
  await d.locator('[data-quick="drill-sprint"]').click();
  await expect(page.getByTestId("stream")).toHaveAttribute(
    "data-mode",
    "sprint",
  );
  await expect(page.getByTestId("stream-prompt")).toBeVisible();
  const title = await page.getByTestId("stream-title").textContent();
  const before = await sessionCount(page);
  // the item completes and the next slides in at once: type its keys only
  await waitForSession(page);
  await perform(
    page,
    planGaps(await sessionGapSpecs(page), PLANNER_PRESETS.leetcode).flat(),
  );
  await expect.poll(() => sessionCount(page)).toBeGreaterThan(before);
  await expect(page.getByTestId("stream-done")).toHaveText("1 done");
  const done = (await attempts(page)).at(-1)!;
  expect(done.mode).toBe("sprint");
  expect(done.fadeLevel).toBe(3);
  expect(
    drills().some((s) => s.title === title && s.id === done.snippetId),
  ).toBe(true);
});

test("fill in the blanks leaves drills out; the drill filters narrow the setup", async ({
  page,
}) => {
  await openSetup(page, "pmode=cloze&size=all");
  const ids = await previewIds(page);
  expect(ids.length).toBeGreaterThan(0);
  expect(ids.some((id) => id.startsWith("drill."))).toBe(false);

  const d = await openSetup(page, "size=all");
  await d.getByTestId("filter-drillTypes").locator('[data-chip="fix"]').click();
  await expect
    .poll(async () => (await previewIds(page)).length)
    .toBe(drills().filter((s) => s.drillType === "fix").length);
  expect(new URL(page.url()).searchParams.get("dtype")).toBe("fix");
  await d
    .getByTestId("filter-drillSets")
    .locator('[data-chip="drill.gotchas"]')
    .click();
  expect(new URL(page.url()).searchParams.get("dset")).toBe("drill.gotchas");
});

test("palette: drill commands and a drill set", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("loading-history")).toHaveCount(0);
  await page.keyboard.press("Control+Shift+P");
  await page.getByTestId("palette-input").fill("Drill set: Gotchas");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("run-progress")).toContainText("1 / ");
  await expect(page.getByTestId("snippet-title")).toHaveText(
    drills().find((s) => s.fileId === "drill.gotchas")!.title,
  );
  await page.keyboard.press("Control+Shift+P");
  await page.getByTestId("palette-input").fill("Drills: Predict the output");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("prompt-code")).toBeVisible();
});

test("Library → drill sets: one row per set, practise this set", async ({
  page,
}) => {
  await page.goto("/library");
  await page.getByTestId("toggle-drill-sets").click();
  await expect(page.getByTestId("drill-sets")).toBeVisible();
  const sets = new Set(drills().map((s) => s.fileId));
  await expect(page.locator("[data-set]")).toHaveCount(sets.size);
  const row = page.locator('[data-set="drill.gotchas"]');
  await expect(row.locator('[data-col="items"]')).toHaveText(
    String(drills().filter((s) => s.fileId === "drill.gotchas").length),
  );
  await expect(row.locator('[data-col="solid"]')).toHaveText("0");
  await row.locator('[data-action="practise-set"]').click();
  await expect(page).toHaveURL(/\/\?ids=/);
  await expect(page.getByTestId("snippet-title")).toHaveText(
    drills().find((s) => s.fileId === "drill.gotchas")!.title,
  );
});

test("Stats → drills: sets done, solid items, most missed, first key per set", async ({
  page,
  request,
}) => {
  // a solid item (clean on two days) and a miss
  const base = fixtureHistory(Date.now()).find((a) => a.snippetId === H1)!;
  const solid = snippet("drill.gotchas.floor-negative");
  const missed = snippet("drill.gotchas.sort-returns-none");
  const add = async (
    id: string,
    hash: string,
    daysAgo: number,
    acc: number,
  ) => {
    const t = Date.now() - daysAgo * DAY;
    const res = await request.post("/api/attempts", {
      data: {
        ...base,
        id: `e2e-drill-stats-${id}-${daysAgo}-${acc}`,
        snippetId: id,
        contentHash: hash,
        fadeLevel: 3,
        accuracy: acc,
        firstKeyMs: 1500,
        finishedAt: new Date(t).toISOString(),
        startedAt: new Date(t - 5000).toISOString(),
        errors: [],
        hints: [],
        hesitations: [],
      },
    });
    expect(res.ok()).toBe(true);
  };
  await add(solid.id, solid.hash, 3, 1);
  await add(solid.id, solid.hash, 2, 1);
  await add(missed.id, missed.hash, 1, 0.5);
  await page.goto("/stats?range=all");
  const panel = page.getByTestId("stats-drills");
  await expect(panel).toBeVisible();
  await expect(panel.getByTestId("stats-drill-sets")).toContainText(
    "sets done",
  );
  await expect(panel.getByTestId("stats-drill-missed")).toContainText(
    missed.title,
  );
  await expect(panel.getByTestId("stats-drill-first-key")).toContainText(
    "Gotchas",
  );
});

test("note a miss: from the results, saved to the inbox, listed and deleted in Settings", async ({
  page,
}) => {
  const s = snippet("drill.gotchas.floor-negative");
  await page.goto(`/?snippet=${s.id}&preset=leetcode`);
  await typeCurrent(page);
  // the notes show their `code` as code, not as backticks (real-Chrome check)
  const notes = page.getByTestId("result-notes");
  await expect(notes.locator("code").first()).toHaveText("//");
  expect(await notes.textContent()).not.toContain("`");
  await page.getByTestId("btn-note-miss").click();
  const box = page.getByTestId("miss-box");
  await expect(box).toBeVisible();
  await expect(box.getByTestId("miss-context")).toHaveValue(s.id);
  await box
    .getByTestId("miss-text")
    .fill("how floor division rounds negatives");
  await box.getByTestId("miss-save").click();
  await expect(box).toHaveCount(0);
  const file = readFileSync(
    path.join(E2E_CONTENT_DIR, "_inbox", "misses.md"),
    "utf8",
  );
  expect(file).toContain(`| ${s.id} | how floor division rounds negatives`);

  // the palette opens it too, with the unit on screen as the context
  await page.keyboard.press("Control+Shift+P");
  await page.getByTestId("palette-input").fill("Note a miss");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("miss-box")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("miss-box")).toHaveCount(0);

  await page.goto("/settings");
  const editor = page.getByTestId("misses-editor");
  const entry = editor.locator("[data-miss]", {
    hasText: "how floor division rounds negatives",
  });
  await expect(entry).toBeVisible();
  await entry.locator('[data-action="delete-miss"]').click();
  await expect(entry).toHaveCount(0);
  expect(
    readFileSync(path.join(E2E_CONTENT_DIR, "_inbox", "misses.md"), "utf8"),
  ).not.toContain("how floor division rounds negatives");
});

test("note a miss during a drill sprint: the box keeps the keys, the context is the item", async ({
  page,
}) => {
  // found in real Chrome: the editor took the focus back (the text went into
  // the drill) and the context was the stream, not the item on screen
  const d = await openSetup(page, "");
  await d.locator('[data-quick="drill-sprint"]').click();
  await waitForSession(page);
  const app = () =>
    page.evaluate(() => {
      const s = (
        window as unknown as {
          __mmt: { session: { snippetId: string; docText: string } };
        }
      ).__mmt.session;
      return { id: s.snippetId, doc: s.docText };
    });
  const before = await app();
  expect(before.id.startsWith("drill.")).toBe(true);

  await page.keyboard.press("Control+Shift+P");
  await page.getByTestId("palette-input").fill("Note a miss");
  await page.keyboard.press("Enter");
  const box = page.getByTestId("miss-box");
  await expect(box).toBeVisible();
  await expect(box.getByTestId("miss-context")).toHaveValue(before.id);
  await expect(box.getByTestId("miss-text")).toBeFocused();
  // typed without clicking the box: every key lands in it, none in the drill
  await page.keyboard.type("zip stops at the shortest");
  await expect(box.getByTestId("miss-text")).toHaveValue(
    "zip stops at the shortest",
  );
  expect((await app()).doc).toBe(before.doc);
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0);
  expect((await app()).doc).toBe(before.doc);
});

test("recall timing: keys that type nothing don't stop the first-key clock; time in another window rates Again", async ({
  page,
}) => {
  // review findings: an arrow key stopped the clock to the first key, and a
  // lookup in another window mid-drill left no trace in the rating
  const s = snippet("drill.gotchas.floor-negative");
  await page.goto(`/?snippet=${s.id}&preset=leetcode`);
  await waitForSession(page);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("End");
  await page.waitForTimeout(1_200);
  // 45 s in another window, on a clock moved forward (no real wait)
  await page.evaluate(() => {
    const real = performance.now.bind(performance);
    let skew = 0;
    performance.now = () => real() + skew;
    window.dispatchEvent(new Event("blur"));
    skew += 45_000;
    window.dispatchEvent(new Event("focus"));
  });
  await typeCurrent(page);
  const a = (await attempts(page)).at(-1)!;
  expect(a.snippetId).toBe(s.id);
  expect(a.firstKeyMs).toBeGreaterThanOrEqual(1_000);
  expect(a.firstKeyMs).toBeLessThan(45_000);
  expect(a.awayMs).toBeGreaterThanOrEqual(45_000);
  await expect(page.getByTestId("result-away")).toContainText(
    "45 s in another window",
  );
});

test("Syntax drills recipe on a seeded history: redo, new drills, easy problems", async ({
  page,
  request,
}) => {
  // a drill missed yesterday (to redo); new drills come from the first unfinished set
  const base = fixtureHistory(Date.now()).find((a) => a.snippetId === H1)!;
  const miss = snippet("drill.gotchas.deep-copy");
  const t = Date.now() - DAY;
  const seeded = await request.post("/api/attempts", {
    data: {
      ...base,
      id: `e2e-drill-recipe-miss-${Date.now()}`,
      snippetId: miss.id,
      contentHash: miss.hash,
      fadeLevel: 3,
      accuracy: 0.4,
      firstKeyMs: 2000,
      finishedAt: new Date(t).toISOString(),
      startedAt: new Date(t - 5000).toISOString(),
      errors: [],
      hints: [],
      hesitations: [],
    },
  });
  expect(seeded.ok()).toBe(true);
  await page.goto("/");
  await expect(page.getByTestId("loading-history")).toHaveCount(0);
  const row = page.getByTestId("today-drills");
  await expect(row).toBeVisible();
  await expect(row.locator("[data-count=redo]")).not.toHaveText("0");
  await row.getByTestId("today-syntax-drills").click();

  await expect(page.getByTestId("recipe-interstitial")).toBeVisible();
  await expect(page.getByTestId("recipe-step-label")).toHaveText(
    "drills to redo · 10 items",
  );
  await page.keyboard.press("Enter");
  // the missed drill comes first (with any other missed this week)
  await waitForSession(page);
  await expect(page.getByTestId("recipe-progress")).toContainText(
    "Syntax drills (15 min) · step 1/4",
  );
  const n = Number(
    ((await page.getByTestId("run-progress").textContent()) ?? "1 / 1").split(
      "/",
    )[1],
  );
  for (let i = 0; i < n; i++) {
    await typeCurrent(page);
    await expect(page.getByTestId("attempt-result")).toBeVisible();
    await page.getByTestId("btn-next").click();
  }
  const redone = (await attempts(page)).filter((a) => a.snippetId === miss.id);
  expect(redone.at(-1)!.recipeRunId).toBeTruthy();
  expect(redone.at(-1)!.firstKeyMs).toBeGreaterThanOrEqual(0);

  // due drills: none yet, passed over; then new drills from the first
  // unfinished set, then two easy problems from memory, to the summary
  const typeStep = async () => {
    await page.keyboard.press("Enter");
    await waitForSession(page);
    const m = Number(
      ((await page.getByTestId("run-progress").textContent()) ?? "1 / 1").split(
        "/",
      )[1],
    );
    for (let i = 0; i < m; i++) {
      await typeCurrent(page);
      await expect(page.getByTestId("attempt-result")).toBeVisible();
      await page.getByTestId("btn-next").click();
    }
    return m;
  };
  await expect(page.getByTestId("recipe-step-label")).toHaveText(
    "new drills · 8 items",
  );
  const fresh = await typeStep();
  expect(fresh).toBeGreaterThan(0);
  await expect(page.getByTestId("recipe-step-label")).toHaveText(
    "easy problems from memory · 2 items",
  );
  await page.keyboard.press("Enter");
  await waitForSession(page);
  await expect(page.getByTestId("fade-level")).toHaveText("fade 3");
  for (let i = 0; i < 2; i++) {
    await typeCurrent(page);
    await expect(page.getByTestId("attempt-result")).toBeVisible();
    await page.getByTestId("btn-next").click();
  }
  await expect(page.getByTestId("recipe-summary")).toBeVisible();
  const rows = page.getByTestId("recipe-steps").locator("tr");
  await expect(rows).toHaveCount(4);
  await expect(rows.nth(1)).toContainText("skipped");
  const all = await attempts(page);
  const easy = all.slice(-2);
  for (const a of easy) {
    expect(a.fadeLevel).toBe(3);
    expect(
      scratchIndex().snippets.find((s) => s.id === a.snippetId)!.difficulty,
    ).toBe("easy");
  }
});
