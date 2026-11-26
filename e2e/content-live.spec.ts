import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { E2E_CONTENT_DIR } from "../playwright.config.ts";

const live = path.join(E2E_CONTENT_DIR, "algorithms", "e2e_live.py");
const broken = path.join(E2E_CONTENT_DIR, "algorithms", "e2e_broken.py");
const dijkstra = path.join(
  E2E_CONTENT_DIR,
  "algorithms",
  "graph",
  "dijkstra.py",
);

function snippet(title: string): string {
  return [
    "# ---",
    "# id: algo.e2e-live",
    `# title: ${title}`,
    "# kind: algorithm",
    "# topics: [array]",
    "# difficulty: easy",
    "# ---",
    "x = 1",
    "",
    "",
    "# @tests",
    "def test_x():",
    "    assert x == 1",
    "",
  ].join("\n");
}

type Marked = { __noReload?: boolean };

test.afterAll(() => {
  rmSync(live, { force: true });
  rmSync(broken, { force: true });
});

test("content edits show up live, without a page reload", async ({ page }) => {
  await page.goto("/library");
  await expect(page.getByTestId("snippet-algo.graph.dijkstra")).toBeVisible();
  const before = Number(
    (await page.getByTestId("snippet-count").textContent())?.split(" ")[0],
  );
  await page.evaluate(() => {
    (window as Marked).__noReload = true;
  });

  // add a file
  writeFileSync(live, snippet("Live one"));
  await expect(page.getByTestId("snippet-algo.e2e-live")).toContainText(
    "Live one",
  );
  await expect(page.getByTestId("snippet-count")).toHaveText(
    `${before + 1} practice units`,
  );

  // edit it, and edit an existing sample
  writeFileSync(live, snippet("Live two"));
  await expect(page.getByTestId("snippet-algo.e2e-live")).toContainText(
    "Live two",
  );
  writeFileSync(
    dijkstra,
    readFileSync(dijkstra, "utf8").replace(
      "# title: Dijkstra's shortest paths (heap)",
      "# title: Dijkstra renamed live",
    ),
  );
  await expect(page.getByTestId("snippet-algo.graph.dijkstra")).toContainText(
    "Dijkstra renamed live",
  );

  // a broken file is reported, everything else keeps working
  writeFileSync(broken, "x = 1\n");
  const panel = page.getByTestId("content-problems");
  await expect(panel).toContainText("content/algorithms/e2e_broken.py:1");
  await expect(page.getByTestId("snippet-algo.graph.dijkstra")).toBeVisible();
  await page.getByTestId("content-problems-dismiss").click();
  await expect(panel).toHaveCount(0);

  // deleting files removes them
  rmSync(live);
  rmSync(broken);
  await expect(page.getByTestId("snippet-algo.e2e-live")).toHaveCount(0);
  await expect(page.getByTestId("snippet-count")).toHaveText(
    `${before} practice units`,
  );

  expect(await page.evaluate(() => (window as Marked).__noReload)).toBe(true);
});
