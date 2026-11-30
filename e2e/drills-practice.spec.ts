/**
 * Phase 2.5 practice integration (D4, D5) end to end: drill sprints with
 * prompt and setup, fill in the blanks leaving drills out, the drill
 * filters, "note a miss" (box, file, Settings list, delete) and recall
 * timing. The drill quick picks, palette commands, Library → drill sets,
 * Stats → drills and the Syntax drills recipe were retired by the question
 * track (S6, S7; DECISIONS #256): the last test checks the recipe redirect.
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
  openSetup,
  previewIds,
  resetUser,
  scratchIndex,
  sessionCount,
  snippet,
} from "./practice-helpers.ts";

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

test("drill sprint: prompt and setup per item, items advance on their own", async ({
  page,
}) => {
  // the drill quick picks are retired (S6); a drill sprint is still a query
  await page.goto("/?kind=drill&pmode=sprint&stream=20&sort=random");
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
  // the drill quick picks are retired (S6); a drill sprint is still a query
  await page.goto("/?kind=drill&pmode=sprint&stream=20&sort=random");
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

test("the retired Syntax drills recipe: its id starts Concept review, a saved run of it is not resumed", async ({
  page,
  request,
}) => {
  await resetUser(request, {
    defaults: {
      editor: null,
      appearance: null,
      practice: null,
      recipe: "syntax-drills",
    },
    settings: {
      lastRecipe: {
        v: 1,
        id: "old-syntax-run",
        recipeId: "syntax-drills",
        name: "Syntax drills (15 min)",
        data: {
          steps: [
            {
              mode: "drill-new",
              source: "auto",
              size: { kind: "count", n: 8 },
              fade: { style: "lines", level: "auto" },
              options: "",
              skipIfEmpty: true,
            },
          ],
        },
        pinned: null,
        index: 0,
        phase: "next",
        query: null,
        stepRunId: null,
        streamUsedMs: 0,
        results: [],
        startedAt: new Date().toISOString(),
        finishedAt: null,
      },
    },
  });
  await page.goto("/");
  await expect(page.getByTestId("today-resume")).toHaveCount(0);
  await page.getByTestId("today-start").click();
  await expect(page.getByTestId("recipe-interstitial")).toContainText(
    "Concept review (15 min)",
  );
});
