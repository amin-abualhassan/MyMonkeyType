/**
 * M4: the command palette (Ctrl+Shift+P) and the app shortcuts, with
 * rebinding and its conflict checks.
 */
import { expect, test, type Page } from "@playwright/test";
import {
  H1,
  H2,
  H3,
  query,
  resetUser,
  SCOPE,
  seedHistory,
  sessionCount,
  snippet,
  userOnDisk,
  waitForEditor,
} from "./practice-helpers.ts";

test.beforeEach(async ({ request }) => {
  await seedHistory(request);
  await resetUser(request);
});

async function practise(page: Page, q = SCOPE) {
  await page.goto(`/?${q}`);
  await waitForEditor(page);
}

async function palette(page: Page, text: string) {
  await page.keyboard.press("Control+Shift+P");
  await expect(page.getByTestId("command-palette")).toBeVisible();
  await page.getByTestId("palette-input").fill(text);
}

// ---- palette ------------------------------------------------------------------

test("palette: fuzzy search runs the picked command", async ({ page }) => {
  await practise(page, `${SCOPE}&preset=leetcode`);
  await palette(page, "fade lvl 2");
  await expect(page.locator("[data-command]").first()).toHaveAttribute(
    "data-command",
    "fade-2",
  );
  const before = await sessionCount(page);
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("command-palette")).toHaveCount(0);
  await expect.poll(() => query(page).get("fade")).toBe("2");
  await expect.poll(() => sessionCount(page)).toBeGreaterThan(before);
  await expect(page.getByTestId("fade-level")).toHaveText("fade 2");
});

test("palette: arrow keys move the selection, a click runs a command", async ({
  page,
}) => {
  await practise(page);
  await palette(page, "mistake mode");
  const items = page.locator("[data-command]");
  await expect(items.nth(0)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowDown");
  await expect(items.nth(1)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowUp");
  await expect(items.nth(0)).toHaveAttribute("aria-selected", "true");
  await page.locator('[data-command="mode-free"]').click();
  await expect.poll(() => query(page).get("mode")).toBe("free");
  await expect(page.getByTestId("mode")).toHaveText("free");
});

test("palette: go to a page, open a snippet, switch presets, toggles", async ({
  page,
}) => {
  await practise(page);
  await palette(page, "go to settings");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("page-settings")).toBeVisible();

  await palette(page, `practise snippet ${snippet(H3).title}`);
  await page.keyboard.press("Enter");
  await expect.poll(() => query(page).get("snippet")).toBe(H3);
  await expect(page.getByTestId("snippet-title")).toHaveText(snippet(H3).title);

  await palette(page, "editor preset vs code");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("preset-bar")).toContainText("vscode");

  await palette(page, "toggle prompt panel");
  await page.keyboard.press("Enter");
  await expect.poll(() => query(page).get("promptpanel")).toBe("0");

  await palette(page, "notes show before");
  await page.keyboard.press("Enter");
  await expect.poll(() => query(page).get("notes")).toBe("before");

  await palette(page, "practise never practised");
  await page.keyboard.press("Enter");
  await expect.poll(() => query(page).get("practised")).toBe("never");

  await palette(page, "open practice setup");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("setup-drawer")).toBeVisible();
});

test("palette: restart, skip and hint", async ({ page }) => {
  await practise(page, `${SCOPE}&preset=leetcode&mode=strict&fade=0`);
  await expect(page.getByTestId("run-progress")).toHaveText("1 / 4");
  await palette(page, "skip to next snippet");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("run-progress")).toHaveText("2 / 4");
  await expect(page.getByTestId("snippet-title")).toHaveText(snippet(H2).title);

  const before = await sessionCount(page);
  await palette(page, "restart snippet");
  await page.keyboard.press("Enter");
  await expect.poll(() => sessionCount(page)).toBeGreaterThan(before);
  await expect(page.getByTestId("run-progress")).toHaveText("2 / 4");

  await waitForEditor(page);
  await palette(page, "hint");
  await page.keyboard.press("Enter");
  // a hint reveals the next token in the ghost layer (it types nothing)
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (
            window as unknown as {
              __mmt: { session: { revealed: unknown[]; docText: string } };
            }
          ).__mmt.session.revealed.length,
      ),
    )
    .toBe(1);
});

test("palette: Escape closes it and does not pause", async ({ page }) => {
  await practise(page);
  await palette(page, "fade");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("command-palette")).toHaveCount(0);
  await expect(page.getByTestId("pause-menu")).toHaveCount(0);
  // Ctrl+Shift+P toggles it too
  await page.keyboard.press("Control+Shift+P");
  await expect(page.getByTestId("command-palette")).toBeVisible();
  await page.keyboard.press("Control+Shift+P");
  await expect(page.getByTestId("command-palette")).toHaveCount(0);
});

// ---- shortcuts ------------------------------------------------------------------

test("shortcuts: Alt+P opens the setup, Escape closes it without pausing", async ({
  page,
}) => {
  await practise(page);
  await page.keyboard.press("Alt+P");
  await expect(page.getByTestId("setup-drawer")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("setup-drawer")).toHaveCount(0);
  await expect(page.getByTestId("pause-menu")).toHaveCount(0);
  // Alt+P works from other pages too
  await page.getByTestId("nav-settings").click();
  await page.keyboard.press("Alt+P");
  await expect(page.getByTestId("setup-drawer")).toBeVisible();
  await expect(page.getByTestId("page-practice")).toBeVisible();
});

test("shortcuts: Escape pauses and resumes; the pause menu acts", async ({
  page,
}) => {
  await practise(page);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("pause-menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("pause-menu")).toHaveCount(0);

  await page.keyboard.press("Escape");
  await page.getByTestId("pause-skip").click();
  await expect(page.getByTestId("pause-menu")).toHaveCount(0);
  await expect(page.getByTestId("run-progress")).toHaveText("2 / 4");

  await waitForEditor(page);
  await page.keyboard.press("Escape");
  await page.getByTestId("pause-end").click();
  await expect(page.getByTestId("session-summary")).toBeVisible();
});

test("shortcuts: Alt+N skips, Alt+R restarts", async ({ page }) => {
  await practise(page);
  await page.keyboard.press("Alt+N");
  await expect(page.getByTestId("run-progress")).toHaveText("2 / 4");
  await waitForEditor(page);
  await page.keyboard.type("zeb");
  const before = await sessionCount(page);
  await page.keyboard.press("Alt+R");
  await expect.poll(() => sessionCount(page)).toBeGreaterThan(before);
  await expect(page.getByTestId("run-progress")).toHaveText("2 / 4");
  const doc = await page.evaluate(
    () =>
      (window as unknown as { __mmt: { session: { docText: string } } }).__mmt
        .session.docText,
  );
  expect(doc).toBe("");
});

test("shortcuts: Alt+S stars and Alt+F flags the current snippet", async ({
  page,
}) => {
  await practise(page, `ids=${H1}`);
  await page.keyboard.press("Alt+S");
  await expect.poll(() => userOnDisk().stars).toEqual([H1]);
  await page.keyboard.press("Alt+F");
  await expect.poll(() => userOnDisk().flags).toEqual([H1]);
  await page.keyboard.press("Alt+S");
  await expect.poll(() => userOnDisk().stars).toEqual([]);
});

test("shortcuts: rebinding, with conflict checks", async ({ page }) => {
  await page.goto("/settings");
  const restart = page.locator('[data-shortcut="restart"]');
  const capture = page.getByTestId("shortcut-capture");
  const error = page.getByTestId("shortcut-error");

  await restart.getByTestId("shortcut-change").click();
  await capture.press("Alt+N");
  await expect(error).toContainText('already "Next snippet"');
  await capture.press("Control+Z");
  await expect(error).toContainText("needed by the editor");
  await capture.press("Shift+K");
  await expect(error).toContainText("would type a character");
  await capture.press("Alt+Y");
  await expect(error).toHaveCount(0);
  await expect(restart.getByTestId("shortcut-combo")).toHaveText("Alt+Y");
  await expect
    .poll(
      () =>
        (userOnDisk().settings["shortcuts"] as Record<string, string>)[
          "restart"
        ],
    )
    .toBe("Alt+Y");

  // the new key works, the old one is free
  await practise(page);
  let before = await sessionCount(page);
  await page.keyboard.press("Alt+R");
  await page.waitForTimeout(300);
  expect(await sessionCount(page)).toBe(before);
  await page.keyboard.press("Alt+Y");
  await expect.poll(() => sessionCount(page)).toBeGreaterThan(before);

  // reset to defaults
  await page.goto("/settings");
  await page.getByTestId("shortcut-reset").click();
  await expect(restart.getByTestId("shortcut-combo")).toHaveText("Alt+R");
  await practise(page);
  before = await sessionCount(page);
  await page.keyboard.press("Alt+R");
  await expect.poll(() => sessionCount(page)).toBeGreaterThan(before);
});
