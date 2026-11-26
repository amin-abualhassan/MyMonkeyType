/**
 * M8: regression tests for the independent review's findings (DECISIONS
 * #110–#125). Each one failed (or would have) before its fix.
 */
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { E2E_CONTENT_DIR, E2E_DATA_DIR } from "../playwright.config.ts";
import { openSnippet, plan, sessionInfo, typeSnippet } from "./typing.ts";
import {
  H1,
  H2,
  H3,
  H4,
  query,
  resetUser,
  SCOPE,
  seedHistory,
  snippet,
  userOnDisk,
  waitForEditor,
} from "./practice-helpers.ts";

const USER_FILE = path.join(E2E_DATA_DIR, "user.json");

test.beforeEach(async ({ request }) => {
  await seedHistory(request);
  await resetUser(request);
});

const title = (page: Page) => page.getByTestId("snippet-title");

// ---- starting sessions --------------------------------------------------------

test("library: practise selection starts it even with a session running", async ({
  page,
}) => {
  await page.goto(`/?${SCOPE}`);
  await waitForEditor(page);
  await expect(page.getByTestId("run-progress")).toHaveText("1 / 4");
  await page.getByTestId("nav-library").click();
  await page.locator(`[data-select="${H3}"]`).check();
  await page.locator(`[data-select="${H4}"]`).check();
  await page.getByTestId("practise-selection").click();
  await expect(page.getByTestId("run-progress")).toHaveText("1 / 2");
  await expect(title(page)).toHaveText(snippet(H3).title);
});

test("stats: practise these starts the weakest snippets", async ({ page }) => {
  await page.goto(`/?${SCOPE}`);
  await waitForEditor(page);
  await page.getByTestId("nav-stats").click();
  const weak = page.getByTestId("stats-weakest").locator("[data-weak]");
  // the list renders after the page; read it once it is there
  await expect(weak.first()).toBeVisible();
  const listed = await weak.evaluateAll((els) =>
    els.map((e) => e.getAttribute("data-weak")!),
  );
  expect(listed.length).toBeGreaterThan(1);
  await page.getByTestId("practise-weakest").click();
  await expect(page.getByTestId("run-progress")).toHaveText(
    `1 / ${listed.length}`,
  );
  await expect(title(page)).toHaveText(snippet(listed[0]!).title);
});

test("palette: a practice preset starts a new session from the practice page", async ({
  page,
}) => {
  await page.goto(`/?ids=${H1}`);
  await waitForEditor(page);
  await page.keyboard.press("Control+Shift+P");
  await page.getByTestId("palette-input").fill("practise never practised");
  await page.keyboard.press("Enter");
  await expect.poll(() => query(page).get("practised")).toBe("never");
  await expect(title(page)).toHaveText(snippet(H4).title);
});

test("home: '/' carries on the session you have", async ({ page }) => {
  await page.goto(`/?${SCOPE}`);
  await waitForEditor(page);
  await page.getByTestId("run-skip").click();
  await expect(page.getByTestId("run-progress")).toHaveText("2 / 4");
  await page.getByTestId("nav-library").click();
  await page.getByTestId("nav-practice").click();
  await expect(page.getByTestId("run-progress")).toHaveText("2 / 4");
  await expect.poll(() => query(page).get("path")).toBe("algorithms/e2e-hist");
});

test("home: '/' resumes the last unfinished session after a reload", async ({
  page,
}) => {
  await page.goto(`/?${SCOPE}`);
  await waitForEditor(page);
  await page.getByTestId("run-skip").click();
  await expect
    .poll(() => JSON.stringify(userOnDisk().lastSession))
    .toContain('"index":1');
  await page.goto("/");
  await expect(page.getByTestId("run-progress")).toHaveText("2 / 4");
  await expect.poll(() => query(page).get("path")).toBe("algorithms/e2e-hist");
});

test("home: with no session to resume, '/' starts the setup practised last", async ({
  page,
  request,
}) => {
  await resetUser(request, {
    settings: { lastSetup: `ids=${H2},${H3}&size=all` },
  });
  await page.goto("/");
  await waitForEditor(page);
  await expect(page.getByTestId("run-progress")).toHaveText("1 / 2");
  await expect(title(page)).toHaveText(snippet(H2).title);
});

test("continue: a timed session doesn't lose the time you were away", async ({
  page,
  request,
}) => {
  // one minute practised, then away for two days
  const day = 24 * 60 * 60 * 1000;
  const started = Date.now() - 2 * day - 60_000;
  await resetUser(request, {
    lastSession: {
      query: "path=algorithms/e2e-hist&size=5m",
      run: {
        id: "run-away",
        queue: [H1, H2, H3, H4],
        index: 1,
        repeatsDone: 0,
        attemptIds: [],
        skipped: [H1],
        startedAt: started,
        pausedMs: 0,
        pausedAt: started + 60_000,
        settings: {
          size: { kind: "minutes", n: 5 },
          repeatEach: 1,
          repeatUntilAccuracy: null,
          fade: "auto",
          mistakeMode: "current",
          editorPreset: "current",
          appearancePreset: "current",
          prefill: true,
          notes: "after",
          promptPanel: true,
        },
        finished: false,
      },
    },
  });
  await page.goto("/");
  await expect(page.getByTestId("run-progress")).toHaveText(
    /^2 · (4:[0-5]\d|3:5\d) left$/,
  );
});

test("a snippet that leaves the library mid-session is skipped once", async ({
  page,
}) => {
  const dir = path.join(E2E_CONTENT_DIR, "algorithms", "e2e-gone");
  const file = (n: string) => path.join(dir, `gone_${n}.py`);
  const body = (n: string) =>
    `# ---\n# id: e2e.gone-${n}\n# title: Gone ${n}\n# kind: algorithm\n# topics: [array]\n# difficulty: easy\n# ---\nx_${n} = ${n.length}\n\n\n# @tests\ndef test_x():\n    assert x_${n} == ${n.length}\n`;
  mkdirSync(dir, { recursive: true });
  for (const n of ["a", "b", "c"]) writeFileSync(file(n), body(n));
  try {
    await page.goto("/?ids=e2e.gone-a,e2e.gone-b,e2e.gone-c&size=all");
    await expect(title(page)).toHaveText("Gone a");
    rmSync(file("a"));
    await expect(title(page)).toHaveText("Gone b");
    await expect(page.getByTestId("run-progress")).toHaveText("2 / 3");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the editor has the keys again after pause, palette and drawer close", async ({
  page,
}) => {
  await openSnippet(page, { id: H2, preset: "leetcode" });
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("pause-menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("pause-menu")).toHaveCount(0);
  await page.keyboard.type("zeb");
  expect((await sessionInfo(page)).doc).toBe("zeb");

  await page.keyboard.press("Control+Shift+P");
  await page.keyboard.press("Escape");
  await page.keyboard.type("ra");
  expect((await sessionInfo(page)).doc).toBe("zebra");

  await page.keyboard.press("Alt+P");
  await page.keyboard.press("Escape");
  await page.keyboard.type("_c");
  expect((await sessionInfo(page)).doc).toBe("zebra_c");
});

// ---- scoring --------------------------------------------------------------------

test("free mode: a mistake counts once, not every key typed after it", async ({
  page,
}) => {
  await openSnippet(page, { id: H2, preset: "leetcode", mode: "free" });
  await page.keyboard.type("zebrX_count = {}");
  let info = await sessionInfo(page);
  expect(info.errors).toBe(1);
  expect(info.complete).toBe(false);
  // fix it: back over the typo, retype the rest
  for (let i = 0; i < "X_count = {}".length; i++)
    await page.keyboard.press("Backspace");
  await page.keyboard.type("a_count = {}");
  await expect(page.getByTestId("attempt-result")).toBeVisible();
  info = await sessionInfo(page);
  expect(info.errors).toBe(1);
  expect(info.accuracy).toBeGreaterThan(0.9);
});

test("submit: free mode only, after typing; speed counts what was typed", async ({
  page,
}) => {
  // strict mode: Ctrl+Enter does nothing
  await openSnippet(page, { id: H3, preset: "leetcode", mode: "strict" });
  await page.keyboard.type("from coll");
  await page.keyboard.press("Control+Enter");
  await page.waitForTimeout(200);
  expect((await sessionInfo(page)).complete).toBe(false);

  // free mode, nothing typed yet: nothing to submit
  await openSnippet(page, { id: H3, preset: "leetcode", mode: "free" });
  await page.keyboard.press("Control+Enter");
  await page.waitForTimeout(200);
  expect((await sessionInfo(page)).complete).toBe(false);

  // free mode, part typed: submitted, CPM from those characters
  const before = await page.request.get("/api/attempts");
  const n = ((await before.json()) as { attempts: unknown[] }).attempts.length;
  await page.keyboard.type("from collections import deque", { delay: 30 });
  await page.keyboard.press("Control+Enter");
  await expect(page.getByTestId("attempt-result")).toBeVisible();
  await expect
    .poll(async () => {
      const r = await page.request.get("/api/attempts");
      return ((await r.json()) as { attempts: unknown[] }).attempts.length;
    })
    .toBe(n + 1);
  const r = await page.request.get("/api/attempts");
  const last = (
    (await r.json()) as {
      attempts: { completed: boolean; cpm: number; effectiveChars: number }[];
    }
  ).attempts.at(-1)!;
  expect(last.completed).toBe(false);
  expect(last.effectiveChars).toBeLessThan(snippet(H3).effectiveChars);
  // ~30 characters in about a second, not the whole 216-character snippet
  expect(last.cpm).toBeLessThan(3000);
});

test("results heatmap lines up with prefill off", async ({ page }) => {
  await openSnippet(page, {
    id: H1,
    preset: "leetcode",
    mode: "strict",
    prefill: false,
  });
  // one wrong key on the signature line (line 0 of what you type)
  await page.keyboard.type("deQ");
  await typeSnippet(
    page,
    plan(snippet(H1), "leetcode", false).map((p, i) =>
      i === 0
        ? { ...p, actions: [{ kind: "type" as const, text: "f add(a, b):" }] }
        : p,
    ),
    { baselineErrors: 1 },
  );
  await expect(page.getByTestId("attempt-result")).toBeVisible();
  const errorLine = await page
    .getByTestId("heatmap")
    .locator("[data-heat~='error']")
    .first()
    .evaluate((cell) => cell.parentElement?.textContent ?? "");
  expect(errorLine.replace(/\s+/g, " ")).toContain("def add(a, b):");
});

// ---- data safety ------------------------------------------------------------------

test("an unreadable user.json is shown, never overwritten", async ({
  page,
  request,
}) => {
  const broken = '{"v": 1, "stars": [,], "oops": true\n';
  writeFileSync(USER_FILE, broken);
  try {
    await page.goto(`/?ids=${H1}`);
    await expect(page.getByTestId("user-error")).toBeVisible();
    await waitForEditor(page);
    await page.keyboard.press("Alt+S");
    await page.getByTestId("nav-settings").click();
    await page.waitForTimeout(500);
    expect(readFileSync(USER_FILE, "utf8")).toBe(broken);
  } finally {
    await resetUser(request);
  }
  // a later explicit write keeps a copy of the unreadable file
  const backups = path.join(E2E_DATA_DIR, "backups");
  expect(
    readdirSync(backups).some((f) => f.startsWith("unreadable-user-")),
  ).toBe(true);
});

test("another tab's changes survive this tab's next save", async ({
  browser,
  request,
}) => {
  await resetUser(request);
  const context = await browser.newContext();
  const a = await context.newPage();
  const b = await context.newPage();
  await b.goto(`/?${SCOPE}`);
  await waitForEditor(b);
  await a.goto(`/?ids=${H1}`);
  await waitForEditor(a);
  await a.keyboard.press("Alt+S");
  await expect.poll(() => userOnDisk().stars).toEqual([H1]);
  // back to tab B: it reads user.json again before it saves anything
  await b.bringToFront();
  await b.evaluate(() => window.dispatchEvent(new Event("focus")));
  await b.waitForTimeout(300);
  await b.getByTestId("run-skip").click();
  await expect
    .poll(() => JSON.stringify(userOnDisk().lastSession))
    .toContain('"index":1');
  expect(userOnDisk().stars).toEqual([H1]);
  await context.close();
});
