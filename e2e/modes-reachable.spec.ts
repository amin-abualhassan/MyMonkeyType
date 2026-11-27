/**
 * Q7 integration (docs/PLAN_PHASE2.md P2-7): every Phase 2 mode is reachable
 * from the setup drawer, the quick picks, the palette and presets, and the
 * Settings sections for fill in the blanks, sprints and symbol drills set
 * what a setup leaves out.
 */
import { expect, test, type Page } from "@playwright/test";
import { waitForSession } from "./gaps.ts";
import {
  openSetup,
  query,
  resetUser,
  seedHistory,
  waitForEditor,
} from "./practice-helpers.ts";

async function palette(page: Page, text: string, id: string) {
  await page.keyboard.press("Control+Shift+P");
  await expect(page.getByTestId("command-palette")).toBeVisible();
  await page.getByTestId("palette-input").fill(text);
  await expect(page.locator("[data-command]").first()).toHaveAttribute(
    "data-command",
    id,
  );
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("command-palette")).toHaveCount(0);
}

test.beforeEach(async ({ request }) => {
  await resetUser(request);
});

test("the drawer offers every mode; picking one starts it", async ({
  page,
}) => {
  const drawer = await openSetup(page, "ids=algo.graph.dijkstra&size=all");
  const modes = await drawer
    .getByTestId("session-pmode")
    .locator("option")
    .evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
  expect(modes).toEqual(["normal", "chunk", "cloze", "sprint", "symbol-drill"]);
  await drawer.getByTestId("session-pmode").selectOption("cloze");
  await page.getByTestId("setup-start").click();
  await expect.poll(() => query(page).get("pmode")).toBe("cloze");
  await waitForSession(page);
  await expect(page.locator(".mmt-overlay .mmt-blank").first()).toBeVisible();
});

test("quick picks: Symbol drill, Cloze review, Daily, Worst lines", async ({
  page,
  request,
}) => {
  await seedHistory(request);
  let drawer = await openSetup(page, "");
  await drawer.locator('[data-preset="symbol-drill"]').click();
  await expect(page.getByTestId("stream")).toHaveAttribute(
    "data-mode",
    "symbol-drill",
  );

  drawer = await openSetup(page, "");
  await drawer.locator('[data-preset="cloze-review"]').click();
  await expect.poll(() => query(page).get("pmode")).toBe("cloze");
  expect(query(page).get("srstate")).toBe("review");
  expect(query(page).get("sort")).toBe("due");

  drawer = await openSetup(page, "");
  await expect(drawer.locator('[data-quick="daily"]')).toHaveText("Daily");
  await drawer.locator('[data-quick="daily"]').click();
  await expect(page.getByTestId("recipe-interstitial")).toContainText(
    "Daily · step 1 of 5",
  );
  await page.getByTestId("recipe-end").click();
  await expect(page.getByTestId("recipe-interstitial")).toHaveCount(0);

  drawer = await openSetup(page, "");
  await drawer.locator('[data-quick="worst-lines"]').click();
  await expect.poll(() => query(page).get("pmode")).toBe("chunk");
  expect(query(page).get("chunk")).toMatch(/^\d+-\d+$/);
  expect(query(page).get("clean")).toBe("3");
});

test("palette: practice modes, start today, worst lines of the last snippet", async ({
  page,
  request,
}) => {
  await seedHistory(request);
  await page.goto("/?ids=algo.graph.dijkstra&size=all");
  await waitForEditor(page);
  await palette(page, "practice mode sprint", "pmode-sprint");
  await expect(page.getByTestId("stream")).toHaveAttribute(
    "data-mode",
    "sprint",
  );
  await palette(page, "practice mode fill", "pmode-cloze");
  await expect.poll(() => query(page).get("pmode")).toBe("cloze");
  await palette(page, "worst lines of the last", "worst-latest");
  await expect.poll(() => query(page).get("pmode")).toBe("chunk");
  await palette(page, "start today", "start-today");
  await expect(page.getByTestId("recipe-interstitial")).toBeVisible();
});

test("a practice preset keeps its mode", async ({ page }) => {
  const drawer = await openSetup(page, "pmode=cloze&density=high");
  await page.getByTestId("setup-save-name").fill("Dense blanks");
  await page.getByTestId("setup-save").click();
  await expect(drawer.locator('[data-preset="my-dense-blanks"]')).toBeVisible();
  await page.keyboard.press("Escape");
  const again = await openSetup(page, "");
  await again.locator('[data-preset="my-dense-blanks"]').click();
  await expect.poll(() => query(page).get("pmode")).toBe("cloze");
  expect(query(page).get("density")).toBe("high");
});

test("Settings: your defaults for fill in the blanks, sprints and symbol drills", async ({
  page,
}) => {
  await page.goto("/settings");
  await page.getByTestId("settings-search").fill("sprint");
  await page.getByTestId("sprint-default-size").selectOption("30s");
  await page.getByTestId("settings-search").fill("symbol drills");
  await page.getByTestId("drill-default-size").selectOption("10");
  await page.getByTestId("drill-default-k").fill("4");
  await page.getByTestId("settings-search").fill("blanks");
  await page.getByTestId("cloze-default-density").selectOption("high");
  await page.getByTestId("cloze-default-show-length").uncheck();
  await expect
    .poll(async () => {
      const u = (await (await page.request.get("/api/user")).json()) as {
        settings: Record<string, unknown>;
      };
      return u.settings["modeDefaults"];
    })
    .toMatchObject({
      sprint: { kind: "seconds", n: 30 },
      drillSize: { kind: "items", n: 10 },
      drill: { k: 4 },
      cloze: { density: "high", showLength: false },
    });

  // a sprint with no length of its own: 30 s
  await page.goto("/?pmode=sprint&preset=leetcode");
  await expect(page.getByTestId("stream-clock")).toHaveText("30s");
  // a symbol drill: 10 items
  await page.goto("/?pmode=symbol-drill&preset=leetcode");
  await expect(page.getByTestId("stream-clock")).toHaveText("0 / 10");
  // the drawer shows the defaults a cloze setup would use
  const drawer = await openSetup(page, "pmode=cloze");
  await expect(drawer.getByTestId("session-density")).toHaveValue("high");
  await expect(drawer.getByTestId("session-show-length")).not.toBeChecked();
  // a setup that names its own value keeps it
  await page.goto("/?pmode=sprint&stream=15s&preset=leetcode");
  await expect(page.getByTestId("stream-clock")).toHaveText("15s");
});

test("the drawer sets a time cap per attempt", async ({ page }) => {
  const drawer = await openSetup(page, "ids=algo.math.fast-power&size=all");
  await drawer.getByTestId("session-cap").fill("25");
  await expect.poll(() => query(page).get("cap")).toBe("25m");
  await drawer.getByTestId("session-cap").fill("");
  await expect.poll(() => query(page).get("cap")).toBeNull();
});
