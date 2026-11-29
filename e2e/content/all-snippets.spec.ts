/**
 * `pnpm e2e:content`: every snippet under content/ typed through the
 * keystroke planner in each built-in editor preset (real key presses),
 * finishing at 100% accuracy. Then, per snippet, one strict run with a
 * wrong key in the middle and one run with the prefill off, rotating
 * through the presets so each preset meets every kind of run; and every
 * accepted alternative of every drill (D2.4), once each. Slow by
 * design; run it when the engine, the editor or the content changes. (The
 * default suite types only the samples.) Phase 2's runs (gaps, chunks,
 * cloze, fade styles) are in extended.spec.ts (`pnpm e2e:content:extended`).
 */
import { expect, test } from "@playwright/test";
import {
  loadSnippets,
  openSnippet,
  perform,
  plan,
  planAnswer,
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

test.describe("strict, one wrong key mid-snippet", () => {
  snippets.forEach((s, i) => {
    const preset = PRESETS[i % PRESETS.length]!;
    test(`${s.id} (${preset})`, async ({ page }) => {
      await openSnippet(page, { id: s.id, preset, mode: "strict" });
      const plans = plan(s, preset);
      const mid = Math.floor(plans.length / 2);
      await typeSnippet(page, plans.slice(0, mid));
      // "~" is never what comes next here (the next line starts with Enter)
      // and opens no suggestion or auto-closed pair
      await perform(page, [{ kind: "type", text: "~" }]);
      const info = await typeSnippet(page, plans.slice(mid), {
        baselineErrors: 1,
      });
      expect(info.complete, `not complete:\n${info.doc}`).toBe(true);
      expect(info.errors).toBe(1);
      expect(info.accuracy).toBeLessThan(1);
      await expect(page.getByTestId("attempt-result")).toBeVisible();
      await expect(page.getByTestId("result-errors")).toHaveText("1");
    });
  });
});

test.describe("accepted alternatives", () => {
  let n = 0;
  for (const s of snippets) {
    (s.alternatives ?? []).forEach((alt, k) => {
      const preset = PRESETS[n++ % PRESETS.length]!;
      test(`${s.id} alternative ${k + 1} (${preset})`, async ({ page }) => {
        await openSnippet(page, { id: s.id, preset });
        const info = await typeSnippet(page, planAnswer(s, alt, preset));
        expect(info.complete, `not complete:\n${info.doc}`).toBe(true);
        expect(info.errors).toBe(0);
        expect(info.accuracy).toBe(1);
        await expect(page.getByTestId("result-form")).toHaveText(
          `alternative ${k + 1}`,
        );
      });
    });
  }
});

test.describe("prefill off", () => {
  // a drill's setup is always shown, so it has no prefill-off run
  const withPrefill = snippets.filter(
    (s) => s.prefill !== "" && s.kind !== "drill",
  );
  withPrefill.forEach((s, i) => {
    const preset = PRESETS[i % PRESETS.length]!;
    test(`${s.id} (${preset})`, async ({ page }) => {
      await openSnippet(page, { id: s.id, preset, prefill: false });
      const info = await typeSnippet(page, plan(s, preset, false));
      expect(info.complete, `not complete:\n${info.doc}`).toBe(true);
      expect(info.errors).toBe(0);
      expect(info.accuracy).toBe(1);
      await expect(page.getByTestId("attempt-result")).toBeVisible();
    });
  });
});
