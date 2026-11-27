/**
 * `pnpm e2e:content`: every snippet under content/ typed through the
 * keystroke planner in each built-in editor preset (real key presses),
 * finishing at 100% accuracy. Then, per snippet, one strict run with a
 * wrong key in the middle and one run with the prefill off, rotating
 * through the presets so each preset meets every kind of run. Phase 2 adds
 * a gap-mode run and a chunk run per snippet (locked ranges). Slow by
 * design; run it when the engine, the editor or the content changes. (The
 * default suite types only the samples.)
 */
import { expect, test } from "@playwright/test";
import { prng } from "../../app/src/engine/fade.ts";
import {
  middleLines,
  openHarness,
  randomTokenGaps,
  sessionGapSpecs,
  startLayout,
  typeGaps,
  waitForSession,
} from "../gaps.ts";
import {
  loadSnippets,
  openSnippet,
  perform,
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

test.describe("prefill off", () => {
  const withPrefill = snippets.filter((s) => s.prefill !== "");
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

// P2-1.1 / P2-8: every snippet once with random token gaps (locked text
// around them), and every snippet of 6+ lines once as a chunk (its middle
// lines typed, the rest locked); presets rotate, mistake modes alternate
test.describe("gap mode", () => {
  snippets.forEach((s, i) => {
    const preset = PRESETS[(i + 1) % PRESETS.length]!;
    const mode = i % 2 === 0 ? "strict" : "free";
    test(`${s.id} (${preset}, ${mode})`, async ({ page }) => {
      await openHarness(page);
      const specs = await startLayout(page, {
        preset,
        prefill: s.prefill,
        target: s.target,
        gaps: randomTokenGaps(s.target, 1000 + i),
        mode,
      });
      const info = await typeGaps(page, specs, preset);
      expect(info.done).toBe(true);
      expect(info.accuracy).toBe(1);
    });
  });
});

test.describe("chunk, middle window", () => {
  const long = snippets.filter((s) => s.typedLines >= 6);
  long.forEach((s, i) => {
    const preset = PRESETS[(i + 2) % PRESETS.length]!;
    test(`${s.id} (${preset})`, async ({ page }) => {
      await openHarness(page);
      const specs = await startLayout(page, {
        preset,
        prefill: s.prefill,
        target: s.target,
        lines: middleLines(s.target),
      });
      const info = await typeGaps(page, specs, preset);
      expect(info.done).toBe(true);
      expect(info.accuracy).toBe(1);
    });
  });
});

// P2-8: one cloze run per unit (medium density, every strategy, fixed seed,
// strict and free alternating) on the practice page
test.describe("cloze, medium density", () => {
  snippets.forEach((s, i) => {
    const preset = PRESETS[i % PRESETS.length]!;
    const mode = i % 2 === 0 ? "free" : "strict";
    test(`${s.id} (${preset}, ${mode})`, async ({ page }) => {
      const q = new URLSearchParams({
        snippet: s.id,
        preset,
        mode,
        fade: "0",
        seed: "13",
        pmode: "cloze",
      });
      await page.goto(`/?${q.toString()}`);
      await waitForSession(page);
      const specs = await sessionGapSpecs(page);
      expect(specs.length).toBeGreaterThan(0);
      const info = await typeGaps(page, specs, preset, { src: "app" });
      expect(info.done).toBe(true);
      expect(info.accuracy).toBe(1);
      await expect(page.getByTestId("cloze-results")).toBeVisible();
    });
  });
});

// P2-8: for 25% of the units (fixed seed), one run in each new fade style
test.describe("fade styles", () => {
  const rand = prng(2026);
  const picked = snippets.filter(() => rand() < 0.25);
  for (const style of ["identifiers", "first-letters", "blocks"] as const) {
    picked.forEach((s, i) => {
      const preset = PRESETS[i % PRESETS.length]!;
      test(`${style}: ${s.id} (${preset})`, async ({ page }) => {
        await openSnippet(page, { id: s.id, preset, extra: { fstyle: style } });
        const info = await typeSnippet(page, plan(s, preset));
        expect(info.complete, `not complete:\n${info.doc}`).toBe(true);
        expect(info.accuracy).toBe(1);
        await expect(page.getByTestId("attempt-result")).toBeVisible();
      });
    });
  }
});
