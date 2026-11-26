/**
 * M4: every session option in the setup drawer, set through the drawer,
 * started, and checked on the typing screen (and in the URL).
 */
import { expect, test, type Page } from "@playwright/test";
import { plan, sessionInfo, typeSnippet } from "./typing.ts";
import {
  H1,
  H2,
  H3,
  openSetup,
  previewIds,
  query,
  resetUser,
  SCOPE,
  seedHistory,
  sessionCount,
  snippet,
  waitForEditor,
} from "./practice-helpers.ts";

const TYPE = "preset=leetcode&mode=strict&fade=0";

test.beforeEach(async ({ request }) => {
  await seedHistory(request);
  await resetUser(request);
});

async function start(page: Page) {
  const before = await sessionCount(page);
  await page.getByTestId("setup-start").click();
  await expect(page.getByTestId("setup-drawer")).toHaveCount(0);
  await expect.poll(() => sessionCount(page)).toBeGreaterThan(before);
  await waitForEditor(page);
}

/** Types the current snippet cleanly to the results screen. */
async function complete(page: Page, id: string, baselineErrors = 0) {
  const info = await typeSnippet(page, plan(snippet(id), "leetcode"), {
    baselineErrors,
  });
  expect(info.complete).toBe(true);
  await expect(page.getByTestId("attempt-result")).toBeVisible();
}

async function next(page: Page) {
  const before = await sessionCount(page);
  await page.getByTestId("btn-next").click();
  await expect.poll(() => sessionCount(page)).toBeGreaterThan(before);
  await waitForEditor(page);
}

test("size: a number of snippets", async ({ page }) => {
  const d = await openSetup(page, "path=algorithms/e2e-hist");
  await d.getByTestId("session-size-kind").selectOption("count");
  await d.getByTestId("session-size-n").fill("2");
  await expect.poll(() => previewIds(page)).toEqual([H1, H2]);
  await expect.poll(() => query(page).get("size")).toBe("2");
  await start(page);
  await expect(page.getByTestId("run-progress")).toHaveText("1 / 2");
});

test("size: minutes", async ({ page }) => {
  const d = await openSetup(page, "path=algorithms/e2e-hist");
  await d.getByTestId("session-size-kind").selectOption("minutes");
  await d.getByTestId("session-size-n").fill("5");
  // a timed session queues everything that matches
  await expect.poll(() => previewIds(page).then((x) => x.length)).toBe(4);
  await expect.poll(() => query(page).get("size")).toBe("5m");
  await start(page);
  await expect(page.getByTestId("run-progress")).toHaveText(
    /^1 · [45]:\d\d left$/,
  );
});

test("size: all matching", async ({ page }) => {
  const d = await openSetup(page, "path=algorithms/e2e-hist&size=2");
  await d.getByTestId("session-size-kind").selectOption("all");
  await expect.poll(() => previewIds(page).then((x) => x.length)).toBe(4);
  await expect.poll(() => query(page).get("size")).toBe("all");
  await start(page);
  await expect(page.getByTestId("run-progress")).toHaveText("1 / 4");
});

test("repeat each snippet N times", async ({ page }) => {
  const d = await openSetup(page, `ids=${H2}&${TYPE}`);
  await d.getByTestId("session-repeat").fill("2");
  await expect.poll(() => query(page).get("repeat")).toBe("2");
  await start(page);
  await expect(page.getByTestId("run-progress")).toHaveText("1 / 1");
  await complete(page, H2);
  await expect(page.getByTestId("btn-next")).toContainText("next");
  await next(page);
  await expect(page.getByTestId("run-progress")).toHaveText("1 / 1 (again ×2)");
  await complete(page, H2);
  await expect(page.getByTestId("btn-next")).toContainText("finish");
  await page.getByTestId("btn-next").click();
  await expect(page.getByTestId("run-done")).toBeVisible();
});

test("repeat until an accuracy is reached", async ({ page }) => {
  const d = await openSetup(page, `ids=${H2}&${TYPE}`);
  await d.getByTestId("session-until").fill("100");
  await expect.poll(() => query(page).get("until")).toBe("100");
  await start(page);
  // one wrong key (strict mode undoes it, but it counts): accuracy < 100%
  await page.keyboard.type("q");
  await expect.poll(() => sessionInfo(page).then((i) => i.errors)).toBe(1);
  await complete(page, H2, 1);
  await expect(page.getByTestId("btn-next")).toContainText("next");
  await next(page);
  await expect(page.getByTestId("run-progress")).toHaveText("1 / 1 (again ×2)");
  await complete(page, H2);
  await expect(page.getByTestId("btn-next")).toContainText("finish");
});

test("fade: a fixed level", async ({ page }) => {
  const d = await openSetup(page, `ids=${H3}&preset=leetcode`);
  await d.getByTestId("session-fade").selectOption("2");
  await expect.poll(() => query(page).get("fade")).toBe("2");
  await start(page);
  await expect(page.getByTestId("fade-level")).toHaveText("fade 2");
});

test("fade: auto is mastered + 1", async ({ page }) => {
  // h1 has fade 0 mastered (two clean attempts), so auto gives fade 1
  const d = await openSetup(page, `ids=${H1}&preset=leetcode&fade=3`);
  await d.getByTestId("session-fade").selectOption("auto");
  await expect.poll(() => query(page).has("fade")).toBe(false);
  await start(page);
  await expect(page.getByTestId("fade-level")).toHaveText("fade 1 (auto)");
});

for (const mode of ["free", "strict"] as const) {
  test(`mistake mode: ${mode}`, async ({ page }) => {
    const d = await openSetup(
      page,
      `ids=${H1}&preset=leetcode&mode=${mode === "free" ? "strict" : "free"}`,
    );
    await d.getByTestId("session-mode").selectOption(mode);
    await expect.poll(() => query(page).get("mode")).toBe(mode);
    await start(page);
    await expect(page.getByTestId("mode")).toHaveText(mode);
  });
}

for (const preset of ["vscode", "leetcode"] as const) {
  test(`editor preset: ${preset}`, async ({ page }) => {
    const d = await openSetup(
      page,
      `ids=${H1}&mode=free&preset=${preset === "vscode" ? "leetcode" : "vscode"}`,
    );
    await d.getByTestId("session-editor").selectOption(preset);
    await expect.poll(() => query(page).get("preset")).toBe(preset);
    await start(page);
    await expect(page.getByTestId("preset-bar")).toContainText(
      `free · ${preset}`,
    );
    // VS Code suggests words from the document ("add"); LeetCode suggests nothing
    await page.keyboard.type("ad");
    if (preset === "vscode") {
      await expect(page.locator(".suggest-widget.visible")).toBeVisible();
    } else {
      await page.waitForTimeout(500);
      await expect(page.locator(".suggest-widget.visible")).toHaveCount(0);
    }
  });
}

test("appearance preset is kept in the URL", async ({ page }) => {
  const d = await openSetup(page, `ids=${H1}`);
  await d.getByTestId("session-appearance").selectOption("vscode");
  await expect.poll(() => query(page).get("look")).toBe("vscode");
  const again = await openSetup(page, query(page).toString());
  await expect(again.getByTestId("session-appearance")).toHaveValue("vscode");
});

test("prefill on and off", async ({ page }) => {
  const d = await openSetup(page, `ids=${H1}&${TYPE}`);
  const s = snippet(H1);
  await start(page);
  // the signature is shown read-only above; you type the body
  await expect(page.getByTestId("typing-editor")).toContainText(
    "def add(a, b):",
  );
  let info = await sessionInfo(page);
  expect(info.target).toBe(s.target);

  await page.getByTestId("open-setup").click();
  await d.getByTestId("session-prefill").uncheck();
  await expect.poll(() => query(page).get("prefill")).toBe("0");
  await start(page);
  // now the signature is part of what you type
  info = await sessionInfo(page);
  expect(info.doc).toBe("");
  expect(info.target).toBe(`${s.prefill}\n${s.target}`);
});

test("notes: before, after and off", async ({ page }) => {
  let d = await openSetup(page, `ids=${H1}&${TYPE}`);
  await d.getByTestId("session-notes").selectOption("before");
  await expect.poll(() => query(page).get("notes")).toBe("before");
  await start(page);
  await expect(page.getByTestId("notes-before")).toContainText("Delta note.");

  d = await openSetup(page, `ids=${H1}&${TYPE}&notes=before`);
  await d.getByTestId("session-notes").selectOption("after");
  await expect.poll(() => query(page).has("notes")).toBe(false);
  await start(page);
  await expect(page.getByTestId("notes-before")).toHaveCount(0);
  await complete(page, H1);
  await expect(page.getByTestId("result-notes")).toContainText("Delta note.");

  d = await openSetup(page, `ids=${H1}&${TYPE}`);
  await d.getByTestId("session-notes").selectOption("off");
  await expect.poll(() => query(page).get("notes")).toBe("off");
  await start(page);
  await expect(page.getByTestId("notes-before")).toHaveCount(0);
  await complete(page, H1);
  await expect(page.getByTestId("result-notes")).toHaveCount(0);
});

test("prompt panel on and off", async ({ page }) => {
  const d = await openSetup(page, `ids=${H1}&${TYPE}`);
  await start(page);
  await expect(page.getByTestId("prompt-panel")).toHaveText(
    "Return the sum of two numbers.",
  );
  await page.getByTestId("open-setup").click();
  await d.getByTestId("session-prompt").uncheck();
  await expect.poll(() => query(page).get("promptpanel")).toBe("0");
  await start(page);
  await expect(page.getByTestId("prompt-panel")).toHaveCount(0);
});

test("the whole session setup survives a reload", async ({ page }) => {
  const q = `${SCOPE}&sort=alphabetical&repeat=2&until=90&fade=1&mode=free&preset=plain&look=vscode&prefill=0&notes=before&promptpanel=0`;
  const d = await openSetup(page, q);
  await expect(d.getByTestId("setup-sort")).toHaveValue("alphabetical");
  await expect(d.getByTestId("session-size-kind")).toHaveValue("all");
  await expect(d.getByTestId("session-repeat")).toHaveValue("2");
  await expect(d.getByTestId("session-until")).toHaveValue("90");
  await expect(d.getByTestId("session-fade")).toHaveValue("1");
  await expect(d.getByTestId("session-mode")).toHaveValue("free");
  await expect(d.getByTestId("session-editor")).toHaveValue("plain");
  await expect(d.getByTestId("session-appearance")).toHaveValue("vscode");
  await expect(d.getByTestId("session-prefill")).not.toBeChecked();
  await expect(d.getByTestId("session-notes")).toHaveValue("before");
  await expect(d.getByTestId("session-prompt")).not.toBeChecked();
  // changing nothing leaves the query as it was
  const keys = [...new URLSearchParams(q).keys()].sort();
  expect([...query(page).keys()].sort()).toEqual(keys);
});
