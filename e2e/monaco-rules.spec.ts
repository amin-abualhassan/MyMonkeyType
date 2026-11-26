/**
 * The Python rules against real Monaco (harness page, real key presses):
 * each onEnter rule, auto-dedent on type, auto-close, overtype, and the
 * Backspace behaviours the planner and engine rely on.
 */
import { expect, test, type Page } from "@playwright/test";

type H = {
  use(p: string): void;
  set(t: string): void;
  get(): string;
  suggestVisible(): boolean;
};

async function open(page: Page, preset = "leetcode") {
  await page.goto("/harness.html");
  await page.waitForFunction(() => "__harness" in window);
  await page.evaluate(
    (p) => (window as unknown as { __harness: H }).__harness.use(p),
    preset,
  );
}
const set = (page: Page, t: string) =>
  page.evaluate(
    (x) => (window as unknown as { __harness: H }).__harness.set(x),
    t,
  );
const get = (page: Page) =>
  page.evaluate(() => (window as unknown as { __harness: H }).__harness.get());

async function enter(page: Page, before: string): Promise<string> {
  await set(page, before);
  await page.keyboard.press("Enter");
  return get(page);
}

test.describe("LeetCode preset (VS Code rules)", () => {
  test.beforeEach(async ({ page }) => open(page));

  test("indent after block starts", async ({ page }) => {
    for (const header of [
      "def f(a, b):",
      "class A:",
      "for x in xs:",
      "if a:",
      "while x:",
      "with f() as g:",
      "try:",
      "    elif y:",
    ]) {
      const indent = header.startsWith("    ") ? "        " : "    ";
      expect(await enter(page, `${header}|`), header).toBe(
        `${header}\n${indent}|`,
      );
    }
  });

  test("keep indentation after a plain line", async ({ page }) => {
    expect(await enter(page, "def f():\n    x = 1|")).toBe(
      "def f():\n    x = 1\n    |",
    );
  });

  test("outdent after pass / break / continue / raise / return", async ({
    page,
  }) => {
    for (const stmt of [
      "pass",
      "break",
      "continue",
      "raise",
      "return",
      "return x + 1",
      "raise ValueError(x)",
    ]) {
      expect(
        await enter(page, `for x in y:\n    if x:\n        ${stmt}|`),
        stmt,
      ).toBe(`for x in y:\n    if x:\n        ${stmt}\n    |`);
    }
  });

  test("Enter between brackets splits the pair (also after return)", async ({
    page,
  }) => {
    expect(await enter(page, "x = foo(|)")).toBe("x = foo(\n    |\n)");
    expect(await enter(page, "def f():\n    return [|]")).toBe(
      "def f():\n    return [\n        |\n    ]",
    );
    expect(await enter(page, "d = {|}")).toBe("d = {\n    |\n}");
  });

  test("continue a comment, and a backslash continuation", async ({ page }) => {
    expect(await enter(page, "# some| text")).toBe("# some\n# | text");
    expect(await enter(page, "x = a + \\|")).toBe("x = a + \\\n    |");
  });

  test("auto-dedent on else/elif/except/finally when ':' is typed", async ({
    page,
  }) => {
    for (const kw of ["else", "elif y", "except ValueError", "finally"]) {
      const before =
        kw.startsWith("except") || kw === "finally" ? "try:" : "if x:";
      await set(page, `${before}\n    a = 1\n    |`);
      await page.keyboard.type(`${kw}:`);
      expect(await get(page), kw).toBe(`${before}\n    a = 1\n${kw}:|`);
    }
  });

  test("auto-close, overtype and Backspace on an empty pair", async ({
    page,
  }) => {
    await set(page, "|");
    await page.keyboard.type("foo(");
    expect(await get(page)).toBe("foo(|)");
    await page.keyboard.type("a)");
    expect(await get(page)).toBe("foo(a)|");
    await set(page, "x = |");
    await page.keyboard.type("[");
    await page.keyboard.press("Backspace");
    expect(await get(page)).toBe("x = |");
    await set(page, "|");
    await page.keyboard.type('s = f"');
    expect(await get(page)).toBe('s = f"|"');
  });

  test("Backspace in leading whitespace removes a whole indent level", async ({
    page,
  }) => {
    await set(page, "        |");
    await page.keyboard.press("Backspace");
    expect(await get(page)).toBe("    |");
  });

  test("Tab inserts 4 spaces", async ({ page }) => {
    await set(page, "|");
    await page.keyboard.press("Tab");
    expect(await get(page)).toBe("    |");
  });

  test("no suggest widget", async ({ page }) => {
    await set(page, "alpha = 1\nalp|");
    await page.keyboard.type("h");
    await page.waitForTimeout(400);
    expect(
      await page.evaluate(() =>
        (window as unknown as { __harness: H }).__harness.suggestVisible(),
      ),
    ).toBe(false);
  });
});

test.describe("Plain preset", () => {
  test.beforeEach(async ({ page }) => open(page, "plain"));

  test("no auto-indent, no auto-close", async ({ page }) => {
    expect(await enter(page, "def f():|")).toBe("def f():\n|");
    await set(page, "|");
    await page.keyboard.type("foo(");
    expect(await get(page)).toBe("foo(|");
  });
});

test.describe("VS Code preset", () => {
  test.beforeEach(async ({ page }) => open(page, "vscode"));

  test("word-based suggestions show, and Enter never accepts them", async ({
    page,
  }) => {
    await set(page, "alphabet = 1\nal|");
    await page.keyboard.type("p");
    await expect
      .poll(() =>
        page.evaluate(() =>
          (window as unknown as { __harness: H }).__harness.suggestVisible(),
        ),
      )
      .toBe(true);
    await page.keyboard.press("Enter");
    expect(await get(page)).toBe("alphabet = 1\nalp\n|");
  });
});
