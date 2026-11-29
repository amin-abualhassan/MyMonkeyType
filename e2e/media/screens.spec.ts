/**
 * `pnpm e2e:screens`: a screenshot of every page in both looks and three
 * themes each (§10 "Visual"), written to test-results/screens/ for review.
 * Not part of `pnpm check`; run it after a UI change and look at the files.
 *
 * Phase 2 (docs/PLAN_PHASE2.md Q7) adds the Today panel, a recipe's
 * interstitial, the recipe editor, fill in the blanks, a sprint, a symbol
 * drill, a card's detail drawer and the weak-symbols panel.
 *
 * Phase 2.5 adds a fix drill (code in its prompt, setup locked), a predict
 * drill and its results, the note-a-miss box, Library → drill sets and the
 * Stats drill panel.
 */
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { openSnippet, perform, plan, typeSnippet } from "../typing.ts";
import { sessionGapSpecs, waitForSession } from "../gaps.ts";
import { PLANNER_PRESETS, planGaps } from "../planner.ts";
import {
  H1,
  resetUser,
  seedHistory,
  snippet,
  userOnDisk,
  waitForEditor,
} from "../practice-helpers.ts";

const OUT = path.resolve("test-results/screens");

const LOOKS = [
  { look: "monkeytype", themes: ["serika_dark", "serika", "nord"] },
  {
    look: "vscode",
    themes: ["vscode_dark_plus", "vscode_light_plus", "dracula"],
  },
] as const;

const savedTheme = () =>
  (userOnDisk().settings["appearance"] as { theme?: string } | undefined)
    ?.theme;

async function chooseLook(page: Page, look: string, theme: string) {
  await page.goto("/settings");
  await expect(page.getByTestId("appearance-editor")).toBeVisible();
  await page.getByTestId("active-appearance").selectOption(look);
  await page
    .locator(`[data-theme-option="${theme}"] [data-action="pick"]`)
    .click();
  await expect.poll(savedTheme).toBe(theme);
}

/**
 * @param fullPage false for very long pages: Chromium repeats a full-page
 *   capture past 16,384 px (the 330-row library table is longer than that)
 */
async function shoot(page: Page, name: string, fullPage = true) {
  // let caret glides, fades and charts settle
  await page.waitForTimeout(400);
  await page.screenshot({
    path: path.join(OUT, `${name}.png`),
    fullPage,
  });
}

for (const { look, themes } of LOOKS) {
  for (const theme of themes) {
    test(`${look} · ${theme}`, async ({ page, request }) => {
      test.setTimeout(240_000);
      const errors: string[] = [];
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      page.on("pageerror", (e) => errors.push(e.message));

      await resetUser(request);
      await seedHistory(request);
      await chooseLook(page, look, theme);
      const name = (p: string) => `${look}-${theme}-${p}`;

      // practice, part typed
      await openSnippet(page, { id: H1, preset: "leetcode" });
      await page.keyboard.type("def add(", { delay: 20 });
      await shoot(page, name("practice"));

      // results after a finished snippet
      await openSnippet(page, { id: H1, preset: "leetcode" });
      await typeSnippet(page, plan(snippet(H1), "leetcode"));
      await expect(page.getByTestId("attempt-result")).toBeVisible();
      await shoot(page, name("results"));

      await page.getByTestId("nav-library").click();
      await expect(page.getByTestId("page-library")).toBeVisible();
      await shoot(page, name("library"), false);

      await page.getByTestId("nav-stats").click();
      await expect(page.getByTestId("page-stats")).toBeVisible();
      await shoot(page, name("stats"));

      await page.getByTestId("nav-settings").click();
      await expect(page.getByTestId("appearance-editor")).toBeVisible();
      await shoot(page, name("settings"));

      // the home page as it opens, with the setup drawer
      await page.goto("/");
      await waitForEditor(page);
      await page.getByTestId("open-setup").click();
      await expect(page.getByTestId("setup-drawer")).toBeVisible();
      await shoot(page, name("setup"));
      await page.keyboard.press("Escape");

      // ---- Phase 2 ----
      // the Today panel (the seeded history gives cards to count)
      await page.goto("/");
      await waitForEditor(page);
      await expect(page.getByTestId("today-panel")).toBeVisible();
      await shoot(page, name("today"));

      // a recipe between its steps
      await page.getByTestId("today-start").click();
      await expect(page.getByTestId("recipe-interstitial")).toBeVisible();
      await shoot(page, name("recipe-interstitial"));
      await page.getByTestId("recipe-end").click();
      await expect(page.getByTestId("recipe-interstitial")).toHaveCount(0);

      // fill in the blanks, the first blank done
      await page.goto(
        "/?snippet=algo.graph.dijkstra&preset=leetcode&mode=strict&fade=0&seed=5&pmode=cloze",
      );
      await waitForSession(page);
      const gaps = await sessionGapSpecs(page);
      await perform(page, planGaps(gaps, PLANNER_PRESETS.leetcode)[0]!);
      await shoot(page, name("cloze"));

      // a sprint, its first item part typed
      await page.goto(
        "/?pmode=sprint&stream=60s&preset=leetcode&mode=strict&seed=3",
      );
      await expect(page.getByTestId("stream")).toBeVisible();
      await waitForSession(page);
      const item = (await sessionGapSpecs(page))[0]!;
      await page.keyboard.type(
        item.target.slice(item.startIndent, item.startIndent + 8),
        { delay: 20 },
      );
      await shoot(page, name("sprint"));

      // a symbol drill
      await page.goto(
        "/?pmode=symbol-drill&stream=60s&preset=leetcode&mode=strict",
      );
      await expect(page.getByTestId("stream")).toBeVisible();
      await waitForSession(page);
      await shoot(page, name("symbol-drill"));

      // the recipe editor
      await page.goto("/settings");
      await page.getByTestId("settings-search").fill("recipes");
      await expect(page.getByTestId("recipe-editor")).toBeVisible();
      await shoot(page, name("recipe-editor"));
      // a step's settings: the setup drawer's own controls
      await page
        .getByTestId("recipe-editor")
        .locator("[data-step-row]")
        .first()
        .locator("[data-action=step-settings]")
        .click();
      await expect(page.locator("[data-step-settings]")).toBeVisible();
      await shoot(page, name("recipe-step"));

      // a card's detail drawer
      await page.goto(`/library?card=${H1}`);
      await expect(page.getByTestId("card-drawer")).toBeVisible();
      await shoot(page, name("card"));

      // the weak-symbols panel
      await page.goto("/stats");
      const weak = page.getByTestId("stats-weak-symbols");
      await expect(weak).toBeVisible();
      await weak.scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      await weak.screenshot({
        path: path.join(OUT, `${name("weak-symbols")}.png`),
      });

      // ---- Phase 2.5: drills ----
      // a fix drill: the prompt's buggy code, the setup locked above
      await page.goto(
        "/?snippet=drill.gotchas.remove-while-iterating&preset=leetcode&mode=strict",
      );
      await waitForSession(page);
      await expect(page.getByTestId("prompt-code")).toBeVisible();
      await page.keyboard.type("nums = [x", { delay: 20 });
      await shoot(page, name("drill-fix"));
      // a predict drill, then its results
      await page.goto(
        "/?snippet=drill.gotchas.floor-negative&preset=leetcode&mode=strict",
      );
      await waitForSession(page);
      await shoot(page, name("drill-predict"));
      await perform(
        page,
        planGaps(await sessionGapSpecs(page), PLANNER_PRESETS.leetcode)[0]!,
      );
      await expect(page.getByTestId("attempt-result")).toBeVisible();
      await shoot(page, name("drill-results"));
      // note a miss (the box over the results)
      await page.getByTestId("btn-note-miss").click();
      await page.getByTestId("miss-text").fill("how // rounds negatives");
      await shoot(page, name("miss-box"));
      await page.keyboard.press("Escape");
      // Library → drill sets, Stats → drills
      await page.goto("/library?view=sets");
      await expect(page.getByTestId("drill-sets")).toBeVisible();
      await shoot(page, name("drill-sets"));
      await page.goto("/stats");
      const drills = page.getByTestId("stats-drills");
      await expect(drills).toBeVisible();
      await drills.scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      await drills.screenshot({
        path: path.join(OUT, `${name("stats-drills")}.png`),
      });

      expect(errors, errors.join("\n")).toEqual([]);
    });
  }
}
