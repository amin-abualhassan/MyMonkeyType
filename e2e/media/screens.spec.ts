/**
 * `pnpm e2e:screens`: a screenshot of every page in both looks and three
 * themes each (§10 "Visual"), written to test-results/screens/ for review.
 * Not part of `pnpm check`; run it after a UI change and look at the files.
 */
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { openSnippet, plan, typeSnippet } from "../typing.ts";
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

async function shoot(page: Page, name: string) {
  // let caret glides, fades and charts settle
  await page.waitForTimeout(400);
  await page.screenshot({
    path: path.join(OUT, `${name}.png`),
    fullPage: true,
  });
}

for (const { look, themes } of LOOKS) {
  for (const theme of themes) {
    test(`${look} · ${theme}`, async ({ page, request }) => {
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
      await shoot(page, name("library"));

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

      expect(errors, errors.join("\n")).toEqual([]);
    });
  }
}
