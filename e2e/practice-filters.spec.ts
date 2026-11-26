/**
 * M4: every filter in the setup drawer and every sort, through the real UI.
 * Each case acts on one control, checks the session preview against an
 * answer worked out by hand from the fixtures (practice-helpers.ts), checks
 * the URL carries it, and reloads the URL to check the same preview comes
 * back (URL round trip).
 */
import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  ALL_H,
  dayString,
  H1,
  H2,
  H3,
  H4,
  openSetup,
  previewIds,
  query,
  resetUser,
  scratchIndex,
  SCOPE,
  seedHistory,
} from "./practice-helpers.ts";

type Case = {
  name: string;
  /** starting query (default: only the fixtures, all of them) */
  base?: string;
  /** user marks for this case */
  marks?: { stars?: string[]; flags?: string[]; hidden?: string[] };
  act: (drawer: Locator, page: Page) => Promise<unknown>;
  /** expected preview, as a set (order is the sort's business) */
  expected: () => string[];
  /** the URL key that must carry the filter */
  key: string;
};

const chip = (d: Locator, group: string, value: string) =>
  d.getByTestId(`filter-${group}`).locator(`[data-chip="${value}"]`);
const range = async (d: Locator, id: string, min: string, max: string) => {
  if (min) await d.getByTestId(`filter-${id}-min`).fill(min);
  if (max) await d.getByTestId(`filter-${id}-max`).fill(max);
};
const select = (d: Locator, id: string, value: string) =>
  d.getByTestId(`filter-${id}`).selectOption(value);
const fixtures = () =>
  scratchIndex().snippets.filter((s) => ALL_H.includes(s.id));

const CASES: Case[] = [
  // ---- content ----
  {
    name: "kind",
    base: "size=all",
    act: (d) => chip(d, "kinds", "idiom").click(),
    expected: () =>
      scratchIndex()
        .snippets.filter((s) => s.kind === "idiom")
        .map((s) => s.id),
    key: "kind",
  },
  {
    name: "kind (exclude)",
    act: async (d) => {
      await chip(d, "kinds", "algorithm").click();
      await chip(d, "kinds", "algorithm").click();
    },
    expected: () => [],
    key: "kind",
  },
  {
    name: "folder",
    base: "size=all",
    act: (d) => chip(d, "paths", "algorithms/e2e-hist").click(),
    expected: () => ALL_H,
    key: "path",
  },
  {
    name: "topics (any)",
    act: async (d) => {
      await chip(d, "topics", "sorting").click();
      await chip(d, "topics", "hashing").click();
    },
    expected: () => [H1, H2],
    key: "topic",
  },
  {
    name: "topics (all)",
    act: async (d) => {
      await chip(d, "topics", "array").click();
      await chip(d, "topics", "sorting").click();
      await d.getByTestId("filter-topics-mode").click();
    },
    expected: () => [H1],
    key: "topic.all",
  },
  {
    name: "patterns",
    act: (d) => chip(d, "patterns", "bfs").click(),
    expected: () => [H3],
    key: "pattern",
  },
  {
    name: "data structures",
    act: (d) => chip(d, "structures", "hashmap").click(),
    expected: () => [H2],
    key: "struct",
  },
  {
    name: "tags (exclude)",
    act: async (d) => {
      await chip(d, "tags", "e2e-beta").click();
      await chip(d, "tags", "e2e-beta").click();
    },
    expected: () => [H1, H4],
    key: "tag",
  },
  {
    name: "difficulty",
    act: (d) => chip(d, "difficulty", "hard").click(),
    expected: () => [H3, H4],
    key: "diff",
  },
  {
    name: "sources",
    act: (d) => chip(d, "sources", "neetcode-150").click(),
    expected: () => [H2],
    key: "src",
  },
  {
    name: "problem number",
    act: (d) => range(d, "problemNumber", "9001", "9001"),
    expected: () => [H1],
    key: "num",
  },
  {
    name: "typed lines",
    act: (d) => range(d, "typedLines", "", "2"),
    expected: () =>
      fixtures()
        .filter((s) => s.typedLines <= 2)
        .map((s) => s.id),
    key: "lines",
  },
  {
    name: "characters",
    act: (d) => range(d, "chars", "150", ""),
    expected: () => [H3, H4],
    key: "chars",
  },
  {
    name: "has prompt",
    act: (d) => select(d, "hasPrompt", "yes"),
    expected: () => [H1],
    key: "hasprompt",
  },
  {
    name: "has prefill",
    act: (d) => select(d, "hasPrefill", "no"),
    expected: () => [H2, H3, H4],
    key: "hasprefill",
  },
  {
    name: "has variants",
    act: (d) => select(d, "hasVariants", "yes"),
    expected: () => [H3, H4],
    key: "variants",
  },
  {
    name: "search text (matches code)",
    act: (d) => d.getByTestId("filter-text").fill("zebra_count"),
    expected: () => [H2],
    key: "q",
  },
  {
    name: "specific snippets",
    base: "size=all",
    act: async (d) => {
      await d.getByTestId("filter-ids-pick").selectOption(H3);
      await d.getByTestId("filter-ids-pick").selectOption(H1);
    },
    expected: () => [H3, H1],
    key: "ids",
  },
  // ---- history ----
  {
    name: "practised: never",
    act: (d) => select(d, "practised", "never"),
    expected: () => [H4],
    key: "practised",
  },
  {
    name: "practised: practised",
    act: (d) => select(d, "practised", "practised"),
    expected: () => [H1, H2, H3],
    key: "practised",
  },
  {
    name: "last practised after",
    act: (d) => d.getByTestId("filter-after").fill(dayString(10)),
    expected: () => [H1],
    key: "after",
  },
  {
    name: "last practised before",
    act: (d) => d.getByTestId("filter-before").fill(dayString(30)),
    expected: () => [H3],
    key: "before",
  },
  {
    name: "last practised more than N days ago",
    act: (d) => d.getByTestId("filter-older").fill("10"),
    expected: () => [H2, H3, H4],
    key: "older",
  },
  {
    name: "attempts",
    act: (d) => range(d, "attempts", "2", ""),
    expected: () => [H1, H2],
    key: "attempts",
  },
  {
    name: "best accuracy",
    act: (d) => range(d, "bestAccuracy", "88", ""),
    expected: () => [H1, H3],
    key: "bestacc",
  },
  {
    name: "last accuracy",
    act: (d) => range(d, "lastAccuracy", "", "80"),
    expected: () => [H2],
    key: "lastacc",
  },
  {
    name: "average accuracy",
    act: (d) => range(d, "avgAccuracy", "95", ""),
    expected: () => [H1],
    key: "avgacc",
  },
  {
    name: "best cpm",
    act: (d) => range(d, "bestCpm", "250", ""),
    expected: () => [H2],
    key: "bestcpm",
  },
  {
    name: "last cpm",
    act: (d) => range(d, "lastCpm", "", "160"),
    expected: () => [H3],
    key: "lastcpm",
  },
  {
    name: "best time",
    act: (d) => range(d, "bestTimeSec", "", "10"),
    expected: () => [H1],
    key: "besttime",
  },
  {
    name: "trend",
    act: (d) => chip(d, "trend", "declining").click(),
    expected: () => [H2],
    key: "trend",
  },
  {
    name: "mistakes per 100 chars",
    act: (d) => range(d, "mistakeRate", "1", ""),
    expected: () => [H2, H3],
    key: "mistakes",
  },
  {
    name: "hints per attempt",
    act: (d) => range(d, "hintRate", "0.5", ""),
    expected: () => [H2],
    key: "hints",
  },
  {
    name: "mastered fade level",
    act: (d) => chip(d, "mastered", "0").click(),
    expected: () => [H1],
    key: "mastered",
  },
  {
    name: "mastered: none",
    act: (d) => chip(d, "mastered", "none").click(),
    expected: () => [H2, H3, H4],
    key: "mastered",
  },
  {
    name: "starred",
    marks: { stars: [H1, H3] },
    act: (d) => select(d, "starred", "yes"),
    expected: () => [H1, H3],
    key: "starred",
  },
  {
    name: "flagged hard",
    marks: { flags: [H2] },
    act: (d) => select(d, "flagged", "no"),
    expected: () => [H1, H3, H4],
    key: "flagged",
  },
  {
    name: "hidden: only hidden",
    marks: { hidden: [H4] },
    act: (d) => select(d, "hidden", "yes"),
    expected: () => [H4],
    key: "hidden",
  },
  {
    name: "hidden: any",
    marks: { hidden: [H4] },
    act: (d) => select(d, "hidden", "any"),
    expected: () => ALL_H,
    key: "hidden",
  },
  {
    name: "changed since last",
    act: (d) => select(d, "changedSinceLast", "yes"),
    expected: () => [H2],
    key: "changed",
  },
];

test.beforeEach(async ({ request }) => {
  await seedHistory(request);
});

const sorted = (xs: string[]) => [...xs].sort();

for (const c of CASES) {
  test(`filter: ${c.name}`, async ({ page, request }) => {
    await resetUser(request, c.marks ?? {});
    const drawer = await openSetup(page, c.base ?? SCOPE);
    if (c.marks?.hidden) {
      // hidden snippets are left out until the filter asks for them
      await expect
        .poll(() => previewIds(page).then(sorted))
        .toEqual(sorted(ALL_H.filter((id) => !c.marks!.hidden!.includes(id))));
    }
    await c.act(drawer, page);
    const expected = c.expected();
    await expect
      .poll(() => previewIds(page).then(sorted))
      .toEqual(sorted(expected));
    await expect(page.getByTestId("match-count")).toContainText(
      `${expected.length} matching`,
    );
    expect(query(page).has(c.key), `URL has ${c.key}: ${page.url()}`).toBe(
      true,
    );

    // the URL alone brings the same setup back
    await openSetup(page, query(page).toString());
    await expect
      .poll(() => previewIds(page).then(sorted))
      .toEqual(sorted(expected));
  });
}

test("filter: picked snippets follow the sort and can be removed again", async ({
  page,
  request,
}) => {
  await resetUser(request);
  const drawer = await openSetup(page, "size=all");
  await drawer.getByTestId("filter-ids-pick").selectOption(H3);
  await drawer.getByTestId("filter-ids-pick").selectOption(H1);
  // curriculum order, not pick order
  await expect.poll(() => previewIds(page)).toEqual([H1, H3]);
  await expect.poll(() => query(page).get("ids")).toBe(`${H3},${H1}`);
  // the first chip is the first one picked (h3)
  await drawer.getByTestId("filter-ids").getByRole("button").first().click();
  await expect.poll(() => previewIds(page)).toEqual([H1]);
  await expect.poll(() => query(page).get("ids")).toBe(H1);
});

// ---- sorts ------------------------------------------------------------------

const SORT_CASES: { sort: string; expected: string[] }[] = [
  { sort: "curriculum", expected: [H1, H2, H3, H4] },
  // titles: h1 Delta, h2 Alpha, h3 Charlie, h4 Bravo
  { sort: "alphabetical", expected: [H2, H4, H3, H1] },
  // h2 easy, h1 medium, h3 and h4 hard (curriculum order breaks the tie)
  { sort: "difficulty", expected: [H2, H1, H3, H4] },
  // effective characters: h2 16, h1 26, h4 157, h3 216
  { sort: "shortest", expected: [H2, H1, H4, H3] },
  { sort: "longest", expected: [H3, H4, H1, H2] },
  // never practised, then 40, 20 and 2 days ago
  { sort: "least-recent", expected: [H4, H3, H2, H1] },
  { sort: "never-first", expected: [H4, H1, H2, H3] },
  // weakness (weakness.ts): h2 0.78, h3 0.70, h4 0.60 (never), h1 0.29
  { sort: "weakest", expected: [H2, H3, H4, H1] },
];

for (const c of SORT_CASES) {
  test(`sort: ${c.sort}`, async ({ page, request }) => {
    await resetUser(request);
    const drawer = await openSetup(page, SCOPE);
    await drawer.getByTestId("setup-sort").selectOption(c.sort);
    await expect.poll(() => previewIds(page)).toEqual(c.expected);
    if (c.sort === "curriculum")
      await expect.poll(() => query(page).has("sort")).toBe(false);
    else await expect.poll(() => query(page).get("sort")).toBe(c.sort);
    await openSetup(page, query(page).toString());
    await expect.poll(() => previewIds(page)).toEqual(c.expected);
  });
}

for (const sort of ["random", "weighted-random"]) {
  test(`sort: ${sort} is seeded, reshuffles, and the seed round-trips`, async ({
    page,
    request,
  }) => {
    await resetUser(request);
    const drawer = await openSetup(page, SCOPE);
    await drawer.getByTestId("setup-sort").selectOption(sort);
    await expect.poll(() => query(page).get("sort")).toBe(sort);
    await expect.poll(() => previewIds(page).then(sorted)).toEqual(ALL_H);
    const seed = query(page).get("seed");
    expect(seed).not.toBeNull();
    const order = await previewIds(page);

    await openSetup(page, query(page).toString());
    await expect.poll(() => previewIds(page)).toEqual(order);

    // reshuffle picks a new seed; some seed gives a different order
    const seen = new Set([order.join()]);
    for (let i = 0; i < 12 && seen.size < 2; i++) {
      await page.getByTestId("setup-reshuffle").click();
      await expect.poll(() => query(page).get("seed")).not.toBe(seed);
      seen.add((await previewIds(page)).join());
    }
    expect(seen.size).toBeGreaterThan(1);
    expect(sorted(await previewIds(page))).toEqual(ALL_H);
  });
}
