/**
 * `pnpm e2e:content`: every snippet under content/ typed through the
 * keystroke planner in each built-in editor preset (real key presses),
 * finishing at 100% accuracy. Slow by design; run it when the engine, the
 * editor or the content changes. (The default suite types only the samples.)
 */
import { expect, test } from "@playwright/test";
import {
  loadSnippets,
  openSnippet,
  plan,
  PRESETS,
  typeSnippet,
} from "../typing.ts";

const snippets = loadSnippets();

test("there is content to type", () => {
  expect(snippets.length).toBeGreaterThan(0);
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
