import { expect, test } from "@playwright/test";
import { blockedWordsIn } from "../tools/blocked-words.ts";

test("app loads in serika_dark with no console errors or blockable URLs", async ({
  page,
}) => {
  const problems: string[] = [];
  const requests: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") problems.push(`console: ${msg.text()}`);
  });
  page.on("pageerror", (err) => problems.push(`pageerror: ${err.message}`));
  page.on("request", (req) => requests.push(req.url()));
  page.on("response", (res) => {
    if (res.status() >= 400)
      problems.push(`http ${res.status()}: ${res.url()}`);
  });

  await page.goto("/");
  await expect(page.getByTestId("page-practice")).toBeVisible();

  const bg = await page.evaluate(
    () => getComputedStyle(document.body).backgroundColor,
  );
  expect(bg).toBe("rgb(50, 52, 55)");
  expect(
    await page.evaluate(() => document.documentElement.dataset["theme"]),
  ).toBe("serika_dark");

  for (const route of ["library", "stats", "settings", "practice"]) {
    await page.getByTestId(`nav-${route}`).click();
    await expect(page.getByTestId(`page-${route}`)).toBeVisible();
  }

  const external = requests.filter((u) => !u.startsWith("http://localhost:"));
  expect(external, "no external requests").toEqual([]);
  const blocked = requests
    .map((u) => ({ url: u, words: blockedWordsIn(new URL(u).pathname) }))
    .filter((r) => r.words.length > 0);
  expect(blocked, "no ad-blocker words in request paths").toEqual([]);
  expect(problems).toEqual([]);
});

test("health endpoint identifies the app", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBe(true);
  expect(await res.json()).toMatchObject({ ok: true, app: "mymonkeytype" });
});

test("VS Code preset loads Monaco's worker with no blockable URLs", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (req) => requests.push(req.url()));
  await page.goto("/?preset=vscode&snippet=algo.graph.dijkstra");
  await page.waitForFunction(() => {
    const h = (window as unknown as { __mmt?: { session: unknown } }).__mmt;
    return Boolean(h?.session);
  });
  await page.locator(".mmt-overlay .monaco-editor").click();
  await page.keyboard.type(
    "def dijkstra(n: int, edges: list[tuple[int, int, int]], src: int) -> list[float]:",
  );
  await page.keyboard.press("Enter");
  await page.keyboard.type("adj = d");
  await expect(page.locator(".suggest-widget.visible")).toBeVisible();
  const workerRequests = requests.filter((u) => u.includes("worker"));
  expect(workerRequests.length, "the editor worker was loaded").toBeGreaterThan(
    0,
  );
  const blocked = requests
    .map((u) => ({ url: u, words: blockedWordsIn(new URL(u).pathname) }))
    .filter((r) => r.words.length > 0);
  expect(blocked).toEqual([]);
  expect(requests.filter((u) => !u.startsWith("http://localhost:"))).toEqual(
    [],
  );
});
