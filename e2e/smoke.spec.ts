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
