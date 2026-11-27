/**
 * `pnpm e2e:content:extended`: Phase 2's runs over every practice unit
 * (docs/PLAN_PHASE2.md P2-8), split from all-snippets.spec.ts when the
 * content grew past the 40-minute budget: one gap-mode run per unit, one
 * chunk run per unit of 6+ lines, one cloze run per unit at medium density,
 * and for 25% of the units (fixed seed) one run per new fade style.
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
  plan,
  PRESETS,
  typeSnippet,
} from "../typing.ts";

const snippets = loadSnippets();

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
