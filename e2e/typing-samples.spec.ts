/**
 * M2: the sample snippets (the five files from M1) typed through the
 * keystroke planner in each built-in editor preset (real key presses),
 * finishing at 100% accuracy. Every other snippet: `pnpm e2e:content`.
 */
import { expect, test } from "@playwright/test";
import {
  loadSnippets,
  openSnippet,
  plan,
  PRESETS,
  typeSnippet,
} from "./typing.ts";

const SAMPLE_FILES = [
  "algorithms/graph/dijkstra.py",
  "data-structures/min_stack.py",
  "python/heapq_basics.py",
  "gotchas/grid_aliasing.py",
  "problems/trapping_rain_water.py",
];
const snippets = loadSnippets().filter((s) => SAMPLE_FILES.includes(s.file));

test("all five sample files are there", () => {
  expect(new Set(snippets.map((s) => s.file)).size).toBe(SAMPLE_FILES.length);
});

for (const preset of PRESETS) {
  test.describe(`preset ${preset}`, () => {
    for (const s of snippets) {
      test(`${s.id}`, async ({ page }) => {
        await openSnippet(page, { id: s.id, preset });
        const info = await typeSnippet(page, plan(s, preset));
        expect(info.complete, `not complete:\n${info.doc}`).toBe(true);
        expect(info.status).toBe("complete");
        expect(info.errors).toBe(0);
        expect(info.accuracy).toBe(1);
        await expect(page.getByTestId("attempt-result")).toBeVisible();
      });
    }
  });
}
