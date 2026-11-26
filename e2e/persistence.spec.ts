/**
 * M3: attempts reach data/history.jsonl and the results screen shows exactly
 * the recorded numbers; state survives a server restart; with the API
 * unreachable attempts queue in the browser and flush once it is back.
 * (All against the e2e scratch data folder, never data/.)
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { E2E_CONTENT_DIR, E2E_DATA_DIR } from "../playwright.config.ts";
import type { AttemptRecord, UserState } from "../app/src/data/schema.ts";
import { fmt } from "../app/src/practice/record.ts";
import {
  loadSnippets,
  openSnippet,
  perform,
  plan,
  typeSnippet,
} from "./typing.ts";

const snippets = loadSnippets();
const byId = (id: string) => snippets.find((s) => s.id === id)!;
const HISTORY = path.join(E2E_DATA_DIR, "history.jsonl");

function history(): AttemptRecord[] {
  if (!existsSync(HISTORY)) return [];
  return readFileSync(HISTORY, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l) as AttemptRecord);
}

async function complete(page: Page, id: string, opts: { fade?: number } = {}) {
  await openSnippet(page, {
    id,
    preset: "leetcode",
    ...(opts.fade === undefined ? {} : { fade: opts.fade }),
  });
  const info = await typeSnippet(page, plan(byId(id), "leetcode"));
  expect(info.complete).toBe(true);
  await expect(page.getByTestId("attempt-result")).toBeVisible();
}

test("an attempt is appended to history.jsonl and the results show its numbers", async ({
  page,
}) => {
  const before = history().length;
  await complete(page, "algo.graph.dijkstra");
  await expect(page.getByTestId("result-status")).toContainText("saved");
  const rows = history();
  expect(rows).toHaveLength(before + 1);
  const r = rows.at(-1)!;
  expect(r).toMatchObject({
    v: 1,
    snippetId: "algo.graph.dijkstra",
    completed: true,
    mistakeMode: "strict",
  });
  expect(r.accuracy).toBe(1);
  expect(r.contentHash).toBe(byId("algo.graph.dijkstra").hash);
  await expect(page.getByTestId("result-cpm")).toHaveText(fmt.cpm(r.cpm));
  await expect(page.getByTestId("result-acc")).toHaveText(fmt.pct(r.accuracy));
  await expect(page.getByTestId("result-time")).toHaveText(
    fmt.time(r.activeMs),
  );
  await expect(page.getByTestId("result-wpm")).toHaveText(fmt.wpm(r.wpm));
  await expect(page.getByTestId("result-errors")).toHaveText(
    String(r.errors.length),
  );
  await expect(page.getByTestId("result-hints")).toHaveText(
    String(r.hints.length),
  );
  await expect(page.getByTestId("result-keys")).toHaveText(
    String(r.keystrokes),
  );
  expect(r.cpm).toBeGreaterThan(0);
  expect(Date.parse(r.finishedAt)).toBeGreaterThanOrEqual(
    Date.parse(r.startedAt),
  );
});

test("errors and hints show on the heatmap; star/flag/hide reach user.json", async ({
  page,
}) => {
  const s = byId("gotcha.grid-aliasing");
  await openSnippet(page, { id: s.id, preset: "leetcode" });
  const plans = plan(s, "leetcode");
  await page.keyboard.press("Control+;");
  await page.keyboard.type("§");
  await perform(
    page,
    plans.flatMap((p) => p.actions),
  );
  await expect(page.getByTestId("attempt-result")).toBeVisible();
  const r = history().at(-1)!;
  expect(r.snippetId).toBe(s.id);
  expect(r.errors).toHaveLength(1);
  expect(r.hints).toHaveLength(1);
  await expect(page.locator('[data-heat~="error"]')).toHaveCount(1);
  await expect(page.locator('[data-heat~="hint"]')).toHaveCount(1);
  for (const b of ["btn-star", "btn-flag", "btn-hide"])
    await page.getByTestId(b).click();
  await expect
    .poll(() => {
      const u = JSON.parse(
        readFileSync(path.join(E2E_DATA_DIR, "user.json"), "utf8"),
      ) as UserState;
      return [
        u.stars.includes(s.id),
        u.flags.includes(s.id),
        u.hidden.includes(s.id),
      ];
    })
    .toEqual([true, true, true]);
});

test("two clean attempts master fade 0, so the next one starts at fade 1", async ({
  page,
}) => {
  const id = "ds.min-stack";
  await complete(page, id, { fade: 0 });
  await page.getByTestId("btn-retry").click();
  const info = await typeSnippet(page, plan(byId(id), "leetcode"));
  expect(info.complete).toBe(true);
  await expect(page.getByTestId("mastery-change")).toContainText("fade 0");
  await openSnippet(page, { id, preset: "leetcode", extra: { fade: "auto" } });
  await expect(page.getByTestId("fade-level")).toHaveText("fade 1 (auto)");
});

test("state survives a server restart", async () => {
  const ids = history().map((a) => a.id);
  expect(ids.length).toBeGreaterThan(0);
  // a second, fresh dev server process on the same data folder
  const port = 4547;
  const server: ChildProcess = spawn("pnpm", ["dev"], {
    shell: true,
    env: {
      ...process.env,
      MMT_PORT: String(port),
      MMT_DATA_DIR: E2E_DATA_DIR,
      MMT_CONTENT_DIR: E2E_CONTENT_DIR,
    },
    stdio: "ignore",
  });
  try {
    const base = `http://localhost:${port}`;
    await expect
      .poll(
        () =>
          fetch(`${base}/api/health`)
            .then((r) => r.ok)
            .catch(() => false),
        { timeout: 60_000 },
      )
      .toBe(true);
    const got = (await (await fetch(`${base}/api/attempts`)).json()) as {
      attempts: AttemptRecord[];
    };
    expect(got.attempts.map((a) => a.id)).toEqual(ids);
    const user = (await (await fetch(`${base}/api/user`)).json()) as UserState;
    expect(user.stars).toContain("gotcha.grid-aliasing");
  } finally {
    if (process.platform === "win32" && server.pid)
      spawn("taskkill", ["/T", "/F", "/PID", String(server.pid)]);
    else server.kill();
  }
});

test("with the API unreachable, attempts queue offline and flush when it is back", async ({
  page,
}) => {
  const before = history().length;
  await page.route("**/api/attempts", (route) =>
    route.request().method() === "POST"
      ? route.abort("connectionrefused")
      : route.continue(),
  );
  await complete(page, "py.heapq.push-pop");
  await expect(page.getByTestId("result-status")).toContainText("queued");
  await expect(page.getByTestId("unsynced-badge")).toHaveText("1 unsynced");
  expect(history()).toHaveLength(before);

  // still queued after a reload (IndexedDB)
  await page.reload();
  await expect(page.getByTestId("unsynced-badge")).toHaveText("1 unsynced");

  await page.unroute("**/api/attempts");
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByTestId("unsynced-badge")).toHaveCount(0);
  const rows = history();
  expect(rows).toHaveLength(before + 1);
  expect(rows.at(-1)!.snippetId).toBe("py.heapq.push-pop");
});
