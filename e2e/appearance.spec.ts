/**
 * M5: appearance. Every theme reaches the page and Monaco; the theme picker
 * (preview, pick, favourites, random); both looks; fonts, carets, focus
 * mode, live stats, ghost opacity, minimap, shape, syntax colours, sounds;
 * a session's `look=`; theme preview in the command palette.
 */
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { Palette } from "../app/src/theme/palette.ts";
import { VSCODE_THEMES } from "../app/src/theme/vscode-themes.ts";
import {
  H1,
  resetUser,
  userOnDisk,
  waitForEditor,
} from "./practice-helpers.ts";

test.beforeEach(async ({ request }) => {
  await resetUser(request);
});

// (palette.ts imports JSON without an import attribute, which Node refuses)
const ALL_THEMES: Palette[] = [
  ...(JSON.parse(
    readFileSync(path.resolve("app/src/theme/palettes.json"), "utf8"),
  ) as Palette[]),
  ...VSCODE_THEMES,
];

const PRACTICE = `/?ids=${H1}&preset=leetcode&mode=strict&fade=0`;

type Look = Record<string, unknown>;
const savedLook = () => (userOnDisk().settings["appearance"] ?? {}) as Look;

async function settings(page: Page) {
  await page.goto("/settings");
  await expect(page.getByTestId("appearance-editor")).toBeVisible();
}

const look = (page: Page, key: string) =>
  page.getByTestId("appearance-editor").locator(`[data-look="${key}"]`);

async function practise(page: Page, url = PRACTICE) {
  await page.goto(url);
  await waitForEditor(page);
}

const html = (page: Page, attr: string) =>
  page.evaluate((a) => document.documentElement.getAttribute(a), attr);

test("every theme (187 + 4 VS Code) reaches the page and the editor", async ({
  page,
}) => {
  await practise(page);
  const failures = await page.evaluate(
    async (themes) => {
      const h = (
        window as unknown as {
          __mmt: { previewTheme: (n: string | null) => void };
        }
      ).__mmt;
      const probe = document.createElement("div");
      document.body.append(probe);
      const canon = (c: string) => {
        probe.style.color = c;
        return getComputedStyle(probe).color;
      };
      const cursor = document.querySelector(".mmt-overlay .cursor")!;
      const out: string[] = [];
      for (const t of themes) {
        h.previewTheme(t.name);
        await new Promise((r) => requestAnimationFrame(() => r(null)));
        await new Promise((r) => requestAnimationFrame(() => r(null)));
        const bg = getComputedStyle(document.body).backgroundColor;
        const caret = getComputedStyle(cursor).backgroundColor;
        if (document.documentElement.dataset["theme"] !== t.name)
          out.push(`${t.name}: data-theme`);
        if (bg !== canon(t.bg)) out.push(`${t.name}: page ${bg} != ${t.bg}`);
        if (caret !== canon(t.caret.slice(0, 7)))
          out.push(`${t.name}: caret ${caret} != ${t.caret}`);
      }
      h.previewTheme(null);
      probe.remove();
      return out;
    },
    ALL_THEMES.map((t) => ({ name: t.name, bg: t.bg, caret: t.caret })),
  );
  expect(failures).toEqual([]);
  expect(await html(page, "data-theme")).toBe("serika_dark");
});

test("theme picker: hover previews, a click saves, favourites, search, random", async ({
  page,
}) => {
  await settings(page);
  const option = (name: string) =>
    page.locator(`[data-theme-option="${name}"]`);

  await option("dracula").hover();
  await expect.poll(() => html(page, "data-theme")).toBe("dracula");
  await page.getByTestId("theme-search").hover();
  await expect.poll(() => html(page, "data-theme")).toBe("serika_dark");
  expect(savedLook()["theme"]).toBeUndefined();

  await option("nord").locator('[data-action="pick"]').click();
  await expect.poll(() => savedLook()["theme"]).toBe("nord");
  await page.getByTestId("theme-search").hover();
  await expect.poll(() => html(page, "data-theme")).toBe("nord");
  await expect(page.getByTestId("theme-current")).toHaveText("nord");

  await option("dracula").locator('[data-action="favourite"]').click();
  await expect
    .poll(() => userOnDisk().settings["favoriteThemes"])
    .toEqual(["dracula"]);
  await page.getByTestId("theme-fav-only").check();
  await expect(page.locator("[data-theme-option]")).toHaveCount(1);
  await page.getByTestId("theme-fav-only").uncheck();

  await page.getByTestId("theme-search").fill("monokai");
  await expect(option("vscode_monokai")).toBeVisible();
  await expect(option("vscode_monokai")).toContainText("VS Code Monokai");
  await page.getByTestId("theme-search").fill("");

  await page.getByTestId("theme-random-now").click();
  await expect.poll(() => savedLook()["theme"]).not.toBe("nord");

  // saved: a reload keeps it
  const chosen = savedLook()["theme"] as string;
  await page.reload();
  await expect.poll(() => html(page, "data-theme")).toBe(chosen);
});

test("random theme for every new snippet", async ({ page }) => {
  await settings(page);
  await page.getByTestId("theme-random").selectOption("all");
  await expect.poll(() => userOnDisk().settings["randomTheme"]).toBe("all");
  await practise(page, `/?path=algorithms/e2e-hist&size=all&preset=leetcode`);
  const first = await html(page, "data-theme");
  await page.keyboard.press("Alt+N");
  await expect.poll(() => html(page, "data-theme")).not.toBe(first);
});

test("the two looks: Monkeytype and VS Code", async ({ page }) => {
  await practise(page);
  expect(await html(page, "data-layout")).toBe("monkeytype");
  await expect(page.getByTestId("status-bar")).toHaveCount(0);
  await expect(page.getByTestId("live-stats")).toBeVisible();
  expect(
    (await page.getByTestId("page-practice").boundingBox())!.width,
  ).toBeLessThanOrEqual(1024);
  await expect(page.locator(".mmt-overlay .line-numbers")).toHaveCount(0);

  await settings(page);
  await page.getByTestId("active-appearance").selectOption("vscode");
  await expect.poll(() => savedLook()["layout"]).toBe("vscode");
  await practise(page);
  expect(await html(page, "data-layout")).toBe("vscode");
  expect(await html(page, "data-theme")).toBe("vscode_dark_plus");
  await expect(page.getByTestId("status-bar")).toBeVisible();
  expect(
    (await page.getByTestId("page-practice").boundingBox())!.width,
  ).toBeGreaterThan(1300);
  await expect(
    page.locator(".mmt-overlay .line-numbers").first(),
  ).toBeVisible();
  const font = await page
    .locator(".mmt-overlay .view-lines")
    .evaluate((e) => [
      getComputedStyle(e).fontFamily,
      getComputedStyle(e).fontSize,
    ]);
  expect(font[0]).toContain("Cascadia Mono");
  expect(font[1]).toBe("14px");
  // live stats live in the status bar
  await page.keyboard.type("t");
  await expect(
    page.getByTestId("status-bar").getByTestId("live-time"),
  ).toBeVisible();
});

test("font, size, line height and ligatures", async ({ page }) => {
  await settings(page);
  await look(page, "fontFamily").selectOption("Fira Code");
  await look(page, "fontSize").fill("24");
  await expect(look(page, "lineHeight")).toHaveValue("38");
  await look(page, "ligatures").check();
  await expect.poll(() => savedLook()["ligatures"]).toBe(true);
  await expect(page.getByTestId("font-sample")).toHaveCSS(
    "font-family",
    /Fira Code/,
  );
  await practise(page);
  const lines = page.locator(".mmt-overlay .view-lines");
  await expect(lines).toHaveCSS("font-family", /Fira Code/);
  await expect(lines).toHaveCSS("font-size", "24px");
  await expect(lines).toHaveCSS("line-height", "38px");
  await expect(lines).toHaveCSS("font-feature-settings", /"liga"(?! 0)/);
});

for (const caret of ["line", "block", "outline", "underline"] as const) {
  test(`caret: ${caret}`, async ({ page }) => {
    await settings(page);
    await look(page, "caretStyle").selectOption(caret);
    await expect.poll(() => savedLook()["caretStyle"]).toBe(caret);
    await practise(page);
    const cls = {
      line: "cursor-line-style",
      block: "cursor-block-style",
      outline: "cursor-block-outline-style",
      underline: "cursor-underline-style",
    }[caret];
    await expect(page.locator(".mmt-overlay .cursors-layer")).toHaveClass(
      new RegExp(cls),
    );
  });
}

for (const [speed, ms] of [
  ["slow", "150ms"],
  ["off", "0ms"],
] as const) {
  test(`smooth caret: ${speed}`, async ({ page }) => {
    await settings(page);
    await look(page, "smoothCaret").selectOption(speed);
    await expect.poll(() => savedLook()["smoothCaret"]).toBe(speed);
    await practise(page);
    const layer = page.locator(".mmt-overlay .cursors-layer");
    if (speed === "off") {
      await expect(layer).not.toHaveClass(/cursor-smooth-caret-animation/);
    } else {
      await expect(layer).toHaveClass(/cursor-smooth-caret-animation/);
      await expect(page.locator(".mmt-overlay .cursor")).toHaveCSS(
        "transition-duration",
        /0.15s/,
      );
    }
    await expect(page.locator(".mmt-editor-stack")).toHaveCSS(
      "--caret-speed",
      ms,
    );
  });
}

test("focus mode hides the page while typing; the mouse brings it back", async ({
  page,
}) => {
  await practise(page);
  const header = page.getByTestId("app-header");
  await expect(header).toHaveCSS("opacity", "1");
  await page.keyboard.type("t");
  await expect(header).toHaveCSS("opacity", "0");
  await expect(page.getByTestId("preset-bar").locator("..")).toHaveCSS(
    "opacity",
    "0",
  );
  await page.mouse.move(200, 200);
  await page.mouse.move(220, 220);
  await expect(header).toHaveCSS("opacity", "1");

  await settings(page);
  await look(page, "focusMode").uncheck();
  await expect.poll(() => savedLook()["focusMode"]).toBe(false);
  await practise(page);
  await page.keyboard.type("t");
  await page.waitForTimeout(400);
  await expect(header).toHaveCSS("opacity", "1");
});

test("live stats can be turned off", async ({ page }) => {
  await practise(page);
  await page.keyboard.type("t");
  await expect(page.getByTestId("live-time")).toBeVisible();
  await settings(page);
  await look(page, "liveStats").uncheck();
  await expect.poll(() => savedLook()["liveStats"]).toBe(false);
  await practise(page);
  await page.keyboard.type("t");
  await page.waitForTimeout(300);
  await expect(page.getByTestId("live-time")).toHaveCount(0);
});

test("ghost opacity, minimap and the shape of hidden code", async ({
  page,
}) => {
  await settings(page);
  await look(page, "ghostOpacity").fill("0.3");
  await look(page, "minimap").check();
  await look(page, "showShape").check();
  await expect.poll(() => savedLook()["showShape"]).toBe(true);
  await practise(page, `/?ids=e2e.h3&preset=leetcode&fade=3`);
  await expect(page.locator(".mmt-ghost-underlay")).toHaveCSS("opacity", "0.3");
  await expect(page.locator(".mmt-overlay .minimap")).toBeVisible();
  await expect(page.locator(".mmt-ghost-underlay .minimap")).toBeHidden();
  await expect(page.locator(".mmt-ghost-shape").first()).toBeAttached();
});

test("syntax colours: from the theme, VS Code, off", async ({ page }) => {
  const keyword = async () => {
    await practise(page);
    return page
      .locator(".mmt-overlay .view-line span span", { hasText: /^def/ })
      .first()
      .evaluate((e) => getComputedStyle(e).color);
  };
  expect(await keyword()).toBe("rgb(226, 183, 20)"); // serika main
  await settings(page);
  await look(page, "syntax").selectOption("vscode");
  await expect.poll(() => savedLook()["syntax"]).toBe("vscode");
  expect(await keyword()).toBe("rgb(86, 156, 214)"); // Dark+ keyword
  await settings(page);
  await look(page, "syntax").selectOption("off");
  await expect.poll(() => savedLook()["syntax"]).toBe("off");
  expect(await keyword()).toBe("rgb(209, 208, 197)"); // serika text
});

test("sounds: clicks on keys, the error sound when the behaviour has it, previews", async ({
  page,
}) => {
  await settings(page);
  await look(page, "clickSound").selectOption("click4");
  await expect.poll(() => savedLook()["clickSound"]).toBe("click4");
  await page.evaluate(() => {
    (window as unknown as { __mmt: { sounds: string[] } }).__mmt.sounds = [];
  });
  await page.getByTestId("preview-errorSound").click();
  expect(
    await page.evaluate(
      () => (window as unknown as { __mmt: { sounds: string[] } }).__mmt.sounds,
    ),
  ).toEqual([expect.stringMatching(/^error1\//)]);

  // the error sound needs "error sound" in the editor behaviour
  await page
    .getByTestId("behavior-editor")
    .locator('[data-toggle="errorSound"]')
    .check();
  const box = page.getByTestId("presets-editor");
  await box.getByTestId("saveas-editor-name").fill("Loud");
  await box.getByTestId("saveas-editor").click();
  await box
    .locator('[data-preset-row="my-loud"] [data-action="default"]')
    .click();
  await expect.poll(() => userOnDisk().defaults.editor).toBe("my-loud");

  await practise(page, `/?ids=${H1}&mode=strict&fade=0`);
  await page.evaluate(() => {
    (window as unknown as { __mmt: { sounds: string[] } }).__mmt.sounds = [];
  });
  await page.keyboard.type("to");
  await page.keyboard.type("Q");
  const sounds = await page.evaluate(
    () => (window as unknown as { __mmt: { sounds: string[] } }).__mmt.sounds,
  );
  expect(sounds.filter((s) => s.startsWith("click4/")).length).toBeGreaterThan(
    2,
  );
  expect(sounds.filter((s) => s.startsWith("error1/"))).toHaveLength(1);
});

test("a session's look applies on the practice page only", async ({ page }) => {
  await practise(page, `${PRACTICE}&look=vscode`);
  expect(await html(page, "data-layout")).toBe("vscode");
  expect(await html(page, "data-theme")).toBe("vscode_dark_plus");
  await page.getByTestId("nav-settings").click();
  await expect.poll(() => html(page, "data-layout")).toBe("monkeytype");
  expect(await html(page, "data-theme")).toBe("serika_dark");
  expect(savedLook()["layout"]).toBeUndefined();
});

test("palette: themes preview while selected; Escape reverts, Enter keeps", async ({
  page,
}) => {
  await practise(page);
  await page.keyboard.press("Control+Shift+P");
  await page.getByTestId("palette-input").fill("theme dracula");
  await expect.poll(() => html(page, "data-theme")).toBe("dracula");
  await page.keyboard.press("Escape");
  await expect.poll(() => html(page, "data-theme")).toBe("serika_dark");
  expect(savedLook()["theme"]).toBeUndefined();

  await page.keyboard.press("Control+Shift+P");
  await page.getByTestId("palette-input").fill("theme dracula");
  await page.keyboard.press("Enter");
  await expect.poll(() => savedLook()["theme"]).toBe("dracula");
  expect(await html(page, "data-theme")).toBe("dracula");

  await page.keyboard.press("Control+Shift+P");
  await page.getByTestId("palette-input").fill("layout vs code");
  await page.keyboard.press("Enter");
  await expect.poll(() => html(page, "data-layout")).toBe("vscode");

  await page.keyboard.press("Control+Shift+P");
  await page.getByTestId("palette-input").fill("font jetbrains");
  await page.keyboard.press("Enter");
  await expect.poll(() => savedLook()["fontFamily"]).toBe("JetBrains Mono");
});

test("light themes switch the page to a light colour scheme", async ({
  page,
}) => {
  await settings(page);
  await page
    .locator('[data-theme-option="serika"] [data-action="pick"]')
    .click();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.colorScheme))
    .toBe("light");
});
