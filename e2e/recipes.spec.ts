/**
 * P2-5.4 / P2-6 end to end: the Today panel with a seeded history (a due
 * card) → "start today" runs the Daily recipe → interstitials (Enter
 * starts, Alt+N or "skip" skips) → the due review typed → the recipe
 * summary; the recipe editor and recipe preset operations in Settings and
 * the palette's "Start recipe"; a reload in the middle of a timed step
 * resumes the recipe with the step's remaining time.
 *
 * Uses real content snippets (not the M4 fixtures, see chunk.spec.ts).
 */
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";
import type { AttemptRecord, UserState } from "../app/src/data/schema.ts";
import { sessionGapSpecs, typeGaps, waitForSession } from "./gaps.ts";
import { PLANNER_PRESETS, planGaps } from "./planner.ts";
import { fixtureHistory, H1, resetUser, snippet } from "./practice-helpers.ts";
import { perform } from "./typing.ts";

const DAY = 86_400_000;
/** Real snippets that can serve as "the due card" (one with no recent attempts is used). */
const DUE_CANDIDATES = [
  "algo.tree.level-order",
  "algo.math.sieve",
  "algo.string.kmp",
  "algo.sort.heapsort",
];

async function attempts(page: Page): Promise<AttemptRecord[]> {
  const res = await page.request.get("/api/attempts");
  return ((await res.json()) as { attempts: AttemptRecord[] }).attempts;
}

async function user(page: Page): Promise<UserState> {
  return (await (await page.request.get("/api/user")).json()) as UserState;
}

/** The mastery ladder (fade 0, 0, 1, 1, 2, 2), ending `daysAgo` days ago. */
async function ladder(
  request: APIRequestContext,
  id: string,
  daysAgo: number,
): Promise<void> {
  const base = fixtureHistory(Date.now()).find((a) => a.snippetId === H1)!;
  const s = snippet(id);
  for (let i = 0; i < 6; i++) {
    const t = Date.now() - daysAgo * DAY - (6 - i) * 3_600_000;
    const a: AttemptRecord = {
      ...base,
      id: `e2e-recipe-${id}-${daysAgo}-${i}`,
      snippetId: id,
      contentHash: s.hash,
      fadeLevel: [0, 0, 1, 1, 2, 2][i]!,
      accuracy: 1,
      finishedAt: new Date(t).toISOString(),
      startedAt: new Date(t - 10_000).toISOString(),
      errors: [],
      hints: [],
    };
    const res = await request.post("/api/attempts", { data: a });
    expect(res.ok()).toBe(true);
  }
}

/** The practice page on "/", with the Today panel up. */
async function home(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page.getByTestId("preset-bar")).toBeVisible();
  await expect(page.getByTestId("loading-history")).toHaveCount(0);
  await expect(page.getByTestId("today-panel")).toBeVisible();
}

async function stepLabel(page: Page): Promise<string> {
  await expect(page.getByTestId("recipe-interstitial")).toBeVisible();
  return (await page.getByTestId("recipe-step-label").textContent()) ?? "";
}

test.beforeEach(async ({ request }) => {
  await resetUser(request);
});

test("Today → Daily recipe → summary", async ({ page, request }) => {
  // new cards left today, whatever earlier specs typed today
  await resetUser(request, { settings: { srs: { newPerDay: 999 } } });
  // a card mastered 20 days ago is overdue now (any other spec's due cards
  // are reviewed in the same step)
  const recent = new Set(
    (await attempts(page))
      .filter((a) => Date.parse(a.finishedAt) > Date.now() - 2 * DAY)
      .map((a) => a.snippetId),
  );
  const DUE = DUE_CANDIDATES.find((id) => !recent.has(id))!;
  await ladder(request, DUE, 20);
  await home(page);
  const counts = page.getByTestId("today-counts");
  const due = Number(await counts.locator("[data-count=due]").textContent());
  expect(due).toBeGreaterThanOrEqual(1);
  expect(
    Number(await counts.locator("[data-count=new]").textContent()),
  ).toBeGreaterThan(0);
  await expect(page.getByTestId("today-panel")).toContainText("Daily: 6 steps");

  await page.getByTestId("today-start").click();
  expect(await stepLabel(page)).toBe("sprint · 60 s");
  await expect(page.getByTestId("recipe-after")).toHaveText(
    "then: due reviews · up to today's limit",
  );
  // the recipe is saved as it goes (resumable)
  await expect
    .poll(async () => (await user(page)).settings["lastRecipe"])
    .toMatchObject({ recipeId: "daily", index: 0, phase: "next" });

  // Alt+N skips the sprint; Enter starts the due reviews
  await page.keyboard.press("Alt+n");
  expect(await stepLabel(page)).toBe("due reviews · up to today's limit");
  await page.keyboard.press("Enter");
  await waitForSession(page);
  await expect(page.getByTestId("recipe-progress")).toContainText(
    "Daily · step 2/6 · due reviews",
  );
  await expect(page.getByTestId("today-panel")).toHaveCount(0);
  await expect(page.getByTestId("run-progress")).toHaveText(`1 / ${due}`);
  for (let i = 0; i < due; i++) {
    await waitForSession(page);
    const specs = await sessionGapSpecs(page);
    const info = await typeGaps(page, specs, "leetcode", { src: "app" });
    expect(info.done).toBe(true);
    await expect(page.getByTestId("attempt-result")).toBeVisible();
    await page.getByTestId("btn-next").click();
  }

  // the session ended: due concepts (none: skipped on its own, S7), then
  // the next step, which is skipped with the button
  expect(await stepLabel(page)).toBe("new cards · up to today's limit");
  await page.getByTestId("recipe-skip").click();
  expect(await stepLabel(page)).toBe("symbol drill · 60 s");
  await page.getByTestId("recipe-skip").click();
  expect(await stepLabel(page)).toBe("worst lines · 1 item");
  await page.keyboard.press("Alt+n");

  // the summary: the reviews, five steps skipped
  await expect(page.getByTestId("recipe-summary")).toBeVisible();
  await expect(page.getByTestId("recipe-attempts")).toHaveText(String(due));
  const rows = page.getByTestId("recipe-steps").locator("tr");
  await expect(rows).toHaveCount(6);
  await expect(rows.nth(0)).toContainText("skipped");
  await expect(rows.nth(1)).toContainText(
    `${due} attempt${due === 1 ? "" : "s"} ·`,
  );
  for (const i of [2, 3, 4, 5])
    await expect(rows.nth(i)).toContainText("skipped");

  // the review is recorded with the recipe run's id
  const run = (await user(page)).settings["lastRecipe"] as {
    id: string;
    phase: string;
  };
  expect(run.phase).toBe("done");
  const review = (await attempts(page))
    .filter((a) => a.snippetId === DUE)
    .at(-1)!;
  expect(review.recipeRunId).toBe(run.id);

  // done: back to practice, the Today panel shows the card is no longer due
  await page.getByTestId("recipe-close").click();
  await expect(page.getByTestId("recipe-summary")).toHaveCount(0);
  await expect(page.getByTestId("today-panel")).toBeVisible();
  await expect(
    page.getByTestId("today-counts").locator("[data-count=due]"),
  ).toHaveText("0");
  await expect
    .poll(async () => (await user(page)).settings["lastRecipe"] ?? null)
    .toBeNull();
});

test("recipe editor: steps, estimate, preset operations; palette starts a recipe", async ({
  page,
}) => {
  await page.goto("/settings");
  await page.getByTestId("settings-search").fill("recipes");
  const editor = page.getByTestId("recipe-editor");
  await expect(editor).toBeVisible();
  await expect(page.getByTestId("recipe-base")).toHaveValue("daily");
  const rows = editor.locator("[data-step-row]");
  await expect(rows).toHaveCount(6);
  const estimate = page.getByTestId("recipe-estimate");
  const ms0 = Number(await estimate.getAttribute("data-ms"));
  expect(ms0).toBeGreaterThan(0);

  // add a step (whole snippets) and make it a cloze step: the estimate grows
  await page.getByTestId("recipe-add-step").click();
  await expect(rows).toHaveCount(7);
  await rows.nth(6).locator("[data-field=mode]").selectOption("cloze");
  await rows.nth(6).locator("[data-field=size]").fill("4");
  await expect
    .poll(async () => Number(await estimate.getAttribute("data-ms")))
    .toBeGreaterThan(ms0);

  // reorder with the keyboard (Alt+↑ on the row) and the buttons
  await rows.nth(6).locator("[data-field=size]").press("Alt+ArrowUp");
  await expect(rows.nth(5).locator("[data-field=mode]")).toHaveValue("cloze");
  await rows.nth(5).locator("[data-action=down]").click();
  await expect(rows.nth(6).locator("[data-field=mode]")).toHaveValue("cloze");
  await rows.nth(6).locator("[data-action=up]").click();
  await expect(rows.nth(5).locator("[data-field=mode]")).toHaveValue("cloze");
  // reorder by dragging the first step onto the second
  await rows.nth(0).dragTo(rows.nth(1));
  await expect(rows.nth(0).locator("[data-field=mode]")).toHaveValue(
    "due-reviews",
  );
  await expect(rows.nth(1).locator("[data-field=mode]")).toHaveValue("sprint");

  // duplicate, then remove the copy
  await rows.nth(0).locator("[data-action=duplicate-step]").click();
  await expect(rows).toHaveCount(8);
  await rows.nth(1).locator("[data-action=remove-step]").click();
  await expect(rows).toHaveCount(7);

  // the cloze step practises your own filters, set with the setup drawer's
  // own controls (point and click, no query text)
  await rows.nth(5).locator("[data-field=source]").selectOption("custom");
  const panel = rows.nth(5).locator("[data-step-settings]");
  await expect(panel).toBeVisible();
  const matching = async () =>
    Number(
      ((await panel.getByTestId("step-matching").textContent()) ?? "").split(
        " ",
      )[0],
    );
  const all = await matching();
  expect(all).toBeGreaterThan(100);
  await panel
    .getByTestId("filter-topics")
    .locator('[data-chip="graph"]')
    .click();
  await expect.poll(matching).toBeLessThan(all);
  expect(await matching()).toBeGreaterThan(0);
  await panel.getByTestId("step-mode").selectOption("strict");
  // a cloze step shows the cloze options (its blanks' density)
  await panel.getByTestId("step-density").selectOption("high");
  await expect(
    editor.locator("[data-field=source-query], [data-field=options]"),
  ).toHaveCount(0);
  await panel.locator("[data-action=close-settings]").click();
  await expect(panel).toHaveCount(0);

  // save as, set default, rename, duplicate, delete
  const presets = page.getByTestId("presets-recipe");
  await page.getByTestId("saveas-recipe-name").fill("Evening");
  await page.getByTestId("saveas-recipe").click();
  const row = presets.locator('[data-preset-row="my-evening"]');
  await expect(row).toBeVisible();
  await expect
    .poll(async () => ((await user(page)).presets.recipe ?? []).length)
    .toBe(1);
  const saved = ((await user(page)).presets.recipe ?? [])[0] as {
    id: string;
    data: {
      steps: {
        mode: string;
        source: string;
        options: string;
        size: { n: number };
      }[];
    };
  };
  expect(saved.id).toBe("my-evening");
  expect(saved.data.steps.map((s) => s.mode)).toEqual([
    "due-reviews",
    "sprint",
    "questions",
    "new-cards",
    "symbol-drill",
    "cloze",
    "chunk-worst",
  ]);
  const cloze = saved.data.steps[5]!;
  expect(cloze.size.n).toBe(4);
  expect(cloze.source.startsWith("q:")).toBe(true);
  expect(new URLSearchParams(cloze.source.slice(2)).get("topic")).toBe("graph");
  const opts = new URLSearchParams(cloze.options);
  expect(opts.get("mode")).toBe("strict");
  expect(opts.get("density")).toBe("high");

  await row.locator("[data-action=default]").click();
  await expect
    .poll(async () => (await user(page)).defaults.recipe)
    .toBe("my-evening");
  await row.locator("[data-action=duplicate]").click();
  const copy = presets.locator('[data-preset-row="my-evening-copy"]');
  await expect(copy).toBeVisible();
  await copy.locator("[data-action=rename]").click();
  await page.getByTestId("rename-input").fill("Night");
  await page.getByTestId("rename-input").press("Enter");
  await expect(copy.getByTestId("preset-name")).toHaveText("Night");
  await copy.locator("[data-action=delete]").click();
  await expect(copy).toHaveCount(0);
  await expect
    .poll(async () => ((await user(page)).presets.recipe ?? []).length)
    .toBe(1);

  // export → import gives a second copy
  await row.locator("[data-action=export]").click();
  const json = await page.getByTestId("export-recipe-text").inputValue();
  await page.getByTestId("import-recipe-text").fill(json);
  await page.getByTestId("import-recipe").click();
  await expect(
    presets.getByTestId("preset-name").filter({ hasText: "Evening (2)" }),
  ).toBeVisible();

  // the default recipe is what Today starts
  await home(page);
  await expect(page.getByTestId("today-panel")).toContainText(
    "Evening: 7 steps",
  );

  // the palette starts any recipe
  await page.keyboard.press("Control+Shift+P");
  await page.getByTestId("palette-input").fill("start recipe warm");
  await expect(page.locator("[data-command]").first()).toHaveAttribute(
    "data-command",
    "recipe-warm-up",
  );
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("recipe-interstitial")).toContainText(
    "Warm-up (10 min) · step 1 of 3",
  );
  await page.getByTestId("recipe-end").click();
  await expect(page.getByTestId("recipe-interstitial")).toHaveCount(0);
  await expect(page.getByTestId("today-panel")).toBeVisible();
});

/** Types the sprint item on screen. */
async function typeItem(page: Page): Promise<void> {
  const specs = await sessionGapSpecs(page);
  for (const keys of planGaps(specs, PLANNER_PRESETS.leetcode))
    await perform(page, keys);
}

const secondsLeft = async (page: Page) =>
  Number(
    ((await page.getByTestId("stream-clock").textContent()) ?? "").replace(
      "s",
      "",
    ),
  );

test("a reload in the middle of a timed step resumes it with the time left", async ({
  page,
  request,
}) => {
  const recipe = {
    id: "my-timed",
    name: "Timed",
    builtIn: false,
    data: {
      steps: [
        {
          mode: "sprint",
          source: "auto",
          size: { kind: "seconds", n: 20 },
          fade: { style: "lines", level: 0 },
          options: "preset=leetcode&mode=strict",
          skipIfEmpty: true,
        },
      ],
    },
  };
  const blank = (await (await request.get("/api/user")).json()) as UserState;
  await resetUser(request, {
    presets: { ...blank.presets, recipe: [recipe] },
    defaults: { ...blank.defaults, recipe: "my-timed" },
  });
  await home(page);
  await page.getByTestId("today-start").click();
  expect(await stepLabel(page)).toBe("sprint · 20 s");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("stream")).toBeVisible();
  await waitForSession(page);
  await expect(page.getByTestId("stream-clock")).toHaveText("20s");
  expect(new URL(page.url()).searchParams.get("pmode")).toBe("sprint");

  // type for a while: the time used is kept in user.json
  await typeItem(page);
  await expect
    .poll(() => secondsLeft(page), { timeout: 15_000 })
    .toBeLessThanOrEqual(14);
  await expect
    .poll(
      async () =>
        ((await user(page)).settings["lastRecipe"] as { streamUsedMs: number })
          .streamUsedMs,
      { timeout: 10_000 },
    )
    .toBeGreaterThanOrEqual(5_000);
  const used = (
    (await user(page)).settings["lastRecipe"] as { streamUsedMs: number }
  ).streamUsedMs;

  // reload on the step's own URL: the recipe and the step come back, with the time left
  await page.reload();
  await expect(page.getByTestId("stream")).toBeVisible();
  await waitForSession(page);
  await expect(page.getByTestId("recipe-progress")).toContainText(
    "Timed · step 1/1 · sprint",
  );
  const left = await secondsLeft(page);
  // what was used when we read it, plus the moments up to the reload
  const atRead = Math.ceil(20 - used / 1000);
  expect(left).toBeLessThanOrEqual(atRead);
  expect(left).toBeGreaterThanOrEqual(atRead - 4);
  expect(left).toBeGreaterThan(0);
  // the items typed before the reload are still the stream's
  expect(
    Number(
      ((await page.getByTestId("stream-done").textContent()) ?? "").split(
        " ",
      )[0],
    ),
  ).toBeGreaterThanOrEqual(1);
  expect(new URL(page.url()).searchParams.get("pmode")).toBe("sprint");
  expect(new URL(page.url()).searchParams.get("stream")).toBe("20s");

  // the clock runs on from there: the step ends when the rest is used up
  const t0 = Date.now();
  await typeItem(page);
  await expect(page.getByTestId("recipe-summary")).toBeVisible({
    timeout: 25_000,
  });
  expect(Date.now() - t0).toBeLessThan(left * 1000 + 5_000);
  const sprints = ((await user(page)).sprints ?? []) as {
    attemptIds: string[];
  }[];
  expect(sprints.length).toBe(1);
  const mine = (await attempts(page)).filter((a) => a.mode === "sprint");
  const runId = ((await user(page)).settings["lastRecipe"] as { id: string })
    .id;
  // items typed before and after the reload all belong to the recipe run
  expect(
    mine.filter((a) => a.recipeRunId === runId).length,
  ).toBeGreaterThanOrEqual(2);
});

/** A user.json with one recipe of these steps as the default. */
async function withRecipe(
  request: APIRequestContext,
  steps: Record<string, unknown>[],
): Promise<void> {
  const blank = (await (await request.get("/api/user")).json()) as UserState;
  await resetUser(request, {
    presets: {
      ...blank.presets,
      recipe: [
        { id: "my-test", name: "Test", builtIn: false, data: { steps } },
      ],
    },
    defaults: { ...blank.defaults, recipe: "my-test" },
  });
}
const STEP = {
  source: "auto",
  fade: { style: "lines", level: 0 },
  options: "preset=leetcode&mode=strict",
  skipIfEmpty: true,
};

test("skip if empty: on, the step is passed over; off, it waits and says so", async ({
  page,
  request,
}) => {
  await withRecipe(request, [
    // no card is due in a fresh user: passed over
    { ...STEP, mode: "due-reviews", size: { kind: "limit", n: 0 } },
    // a source that matches nothing, with skip if empty off
    {
      ...STEP,
      mode: "normal",
      source: "q:ids=no.such.snippet",
      size: { kind: "count", n: 1 },
      skipIfEmpty: false,
    },
  ]);
  await home(page);
  await page.getByTestId("today-start").click();
  await expect(page.getByTestId("recipe-interstitial")).toContainText(
    "Test · step 2 of 2",
  );
  await expect(page.getByTestId("recipe-empty")).toBeVisible();
  await expect(page.getByTestId("recipe-continue")).toBeDisabled();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("recipe-interstitial")).toContainText(
    "step 2 of 2",
  );
  await page.keyboard.press("Alt+n");
  await expect(page.getByTestId("recipe-summary")).toBeVisible();
  const rows = page.getByTestId("recipe-steps").locator("tr");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText("skipped");
  await expect(rows.nth(1)).toContainText("skipped");
});

test("a reload on a step's last results ends the step instead of repeating it", async ({
  page,
  request,
}) => {
  await withRecipe(request, [
    {
      ...STEP,
      mode: "normal",
      source: "q:ids=algo.math.fast-power",
      size: { kind: "count", n: 1 },
    },
    { ...STEP, mode: "symbol-drill", size: { kind: "seconds", n: 30 } },
  ]);
  await home(page);
  await page.getByTestId("today-start").click();
  await page.keyboard.press("Enter");
  await waitForSession(page);
  const specs = await sessionGapSpecs(page);
  const info = await typeGaps(page, specs, "leetcode", { src: "app" });
  expect(info.done).toBe(true);
  await expect(page.getByTestId("attempt-result")).toBeVisible();
  // the attempt is saved; reload before pressing "next"
  await expect
    .poll(
      async () =>
        (await attempts(page)).filter(
          (a) =>
            a.snippetId === "algo.math.fast-power" &&
            a.recipeRunId !== undefined,
        ).length,
    )
    .toBeGreaterThan(0);
  await expect
    .poll(
      async () =>
        (
          (await user(page)).lastSession as {
            run: { finished: boolean };
          } | null
        )?.run.finished ?? false,
    )
    .toBe(true);
  await page.reload();
  await expect(page.getByTestId("recipe-interstitial")).toContainText(
    "Test · step 2 of 2",
  );
  await page.getByTestId("recipe-skip").click();
  await expect(page.getByTestId("recipe-attempts")).toHaveText("1");
});

test("a paused sprint's clock stops", async ({ page }) => {
  await page.goto("/?pmode=sprint&stream=30s&preset=leetcode&mode=strict");
  await expect(page.getByTestId("stream")).toBeVisible();
  await waitForSession(page);
  await typeItem(page);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("pause-menu")).toBeVisible();
  const atPause = await secondsLeft(page);
  await page.waitForTimeout(3_000);
  expect(await secondsLeft(page)).toBe(atPause);
  await page.getByTestId("pause-resume").click();
  await expect.poll(() => secondsLeft(page)).toBeLessThan(atPause);
});

test("each step runs with its own setup, not the one before it", async ({
  page,
  request,
}) => {
  const one = {
    source: "q:ids=algo.math.fast-power",
    size: { kind: "count", n: 1 },
  };
  await withRecipe(request, [
    { ...STEP, ...one, mode: "normal", fade: { style: "lines", level: 0 } },
    { ...STEP, ...one, mode: "normal", fade: { style: "lines", level: 2 } },
    { ...STEP, mode: "symbol-drill", size: { kind: "seconds", n: 30 } },
  ]);
  await home(page);
  await page.getByTestId("today-start").click();
  for (const fade of [0, 2]) {
    await expect(page.getByTestId("recipe-interstitial")).toBeVisible();
    await page.keyboard.press("Enter");
    await waitForSession(page);
    const specs = await sessionGapSpecs(page);
    const info = await typeGaps(page, specs, "leetcode", { src: "app" });
    expect(info.done).toBe(true);
    await expect(page.getByTestId("attempt-result")).toBeVisible();
    const last = (await attempts(page))
      .filter((a) => a.snippetId === "algo.math.fast-power")
      .at(-1)!;
    expect(last.fadeLevel).toBe(fade);
    await page.getByTestId("btn-next").click();
  }
  // the drill step: a symbol drill (it once mounted as a sprint over the
  // previous step's snippets, from a URL that hadn't caught up yet)
  await expect(page.getByTestId("recipe-step-label")).toHaveText(
    "symbol drill · 30 s",
  );
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("stream")).toHaveAttribute(
    "data-mode",
    "symbol-drill",
  );
  await expect(page.getByTestId("stream-clock")).toHaveText("30s");
});

test("a stream step after a session ended from the pause menu is its own mode", async ({
  page,
  request,
}) => {
  await withRecipe(request, [
    // a fixed snippet (new cards could be used up by earlier specs today)
    {
      ...STEP,
      mode: "normal",
      source: "q:ids=algo.math.fast-power",
      size: { kind: "count", n: 1 },
    },
    { ...STEP, mode: "symbol-drill", size: { kind: "seconds", n: 30 } },
  ]);
  await home(page);
  await page.getByTestId("today-start").click();
  await page.keyboard.press("Enter");
  await waitForSession(page);
  await page.keyboard.type("def ");
  await page.keyboard.press("Escape");
  await page.getByTestId("pause-end").click();
  await expect(page.getByTestId("recipe-step-label")).toHaveText(
    "symbol drill · 30 s",
  );
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("stream")).toHaveAttribute(
    "data-mode",
    "symbol-drill",
  );
  // type one item, then end the step early from the pause menu: the item
  // still counts for the step
  await typeItem(page);
  await expect(page.getByTestId("stream-done")).toHaveText("1 done");
  await page.keyboard.press("Escape");
  await page.getByTestId("pause-end").click();
  await expect(page.getByTestId("recipe-summary")).toBeVisible();
  await expect(
    page.getByTestId("recipe-steps").locator("tr").nth(1),
  ).toContainText("1 attempt ·");
});

test("recipe editor: use last setup fills a step's filters and options", async ({
  page,
  request,
}) => {
  await resetUser(request, {
    settings: { lastSetup: "kind=gotcha&mode=free" },
  });
  await page.goto("/settings");
  await page.getByTestId("settings-search").fill("recipes");
  const editor = page.getByTestId("recipe-editor");
  const row = editor.locator("[data-step-row]").first();
  await row.locator("[data-action=step-settings]").click();
  const panel = row.locator("[data-step-settings]");
  await panel.locator("[data-action=use-last]").click();
  await expect(row.locator("[data-field=source]")).toHaveValue("custom");
  await expect(
    panel.getByTestId("filter-kinds").locator('[data-chip="gotcha"]'),
  ).toHaveAttribute("data-state", /include/);
  await expect(panel.getByTestId("step-mode")).toHaveValue("free");
  await page.getByTestId("saveas-recipe-name").fill("Gotchas");
  await page.getByTestId("saveas-recipe").click();
  await expect
    .poll(async () => ((await user(page)).presets.recipe ?? []).length)
    .toBe(1);
  const step = (
    ((await user(page)).presets.recipe ?? [])[0] as {
      data: { steps: { source: string; options: string }[] };
    }
  ).data.steps[0]!;
  expect(new URLSearchParams(step.source.slice(2)).get("kind")).toBe("gotcha");
  expect(new URLSearchParams(step.options).get("mode")).toBe("free");
});

test("Interview mode: the time cap runs from when the problem is shown", async ({
  page,
}) => {
  // a short cap on any problem: shown at once, counting before any key
  await page.goto(
    "/?snippet=algo.math.fast-power&preset=leetcode&mode=strict&fade=0&cap=8s",
  );
  await waitForSession(page);
  const cap = page.getByTestId("attempt-cap");
  await expect(cap).toBeVisible();
  const left = async () => {
    const [m, sec] = ((await cap.textContent()) ?? "0:00").split(":");
    return Number(m) * 60 + Number(sec);
  };
  await expect.poll(left, { timeout: 4_000 }).toBeLessThanOrEqual(6);
  // the pause menu stops it
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("pause-menu")).toBeVisible();
  // (the display catches up with the paused clock within a tick)
  await page.waitForTimeout(500);
  const atPause = await left();
  await page.waitForTimeout(2_000);
  expect(await left()).toBe(atPause);
  await page.getByTestId("pause-resume").click();
  // time up with nothing typed: the attempt ends as it is, not completed
  await expect(page.getByTestId("attempt-result")).toBeVisible({
    timeout: 12_000,
  });
  const last = (await attempts(page))
    .filter((a) => a.snippetId === "algo.math.fast-power")
    .at(-1)!;
  expect(last.completed).toBe(false);
});

test("Interview mode from the palette shows its cap before any key", async ({
  page,
}) => {
  await home(page);
  await page.keyboard.press("Control+Shift+P");
  await page.getByTestId("palette-input").fill("start recipe interview");
  await page.keyboard.press("Enter");
  // S5: Interview mode solves one hard problem from blank
  expect(await stepLabel(page)).toBe("solve from blank · 1 item · 25 min cap");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("solve")).toBeVisible();
  const cap = page.getByTestId("attempt-cap");
  await expect(cap).toBeVisible();
  await expect.poll(async () => cap.textContent()).toMatch(/^24:5\d$/);
});
