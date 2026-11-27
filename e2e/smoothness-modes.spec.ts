/**
 * Phase 2 smoothness (docs/PLAN_PHASE2.md, Q7), with the §10 budgets:
 * - a sprint typed at 160 WPM: keystroke to painted frame p95 < 16 ms, and
 *   each next item ready (its editor on screen) under 100 ms after the
 *   last key of the item before;
 * - a cloze item typed at 160 WPM: keystroke to frame p95 < 16 ms, and the
 *   caret in the next blank (auto jump, Tab) on the frame after the key,
 *   always under 100 ms.
 */
import { expect, test, type Page } from "@playwright/test";
import { sessionGapSpecs, waitForSession } from "./gaps.ts";
import { PLANNER_PRESETS, planGaps, type Action } from "./planner.ts";
import { resetUser } from "./practice-helpers.ts";
import { typePaced } from "./smooth-helpers.ts";

/** ms between keys: 75 ms = 160 WPM */
const KEY_DELAY = 75;

type Probe = {
  lat: number[];
  /** keys that moved the caret into another blank: key → frame with the caret there */
  jumps: number[];
  /** a stream's next item: last key → the new editor's first frame */
  switches: number[];
  on: boolean;
};

type Session = {
  editor: {
    getModel(): { getOffsetAt(p: unknown): number } | null;
    getPosition(): unknown;
  };
  gapRanges: { start: number; end: number }[];
};
type Win = {
  __mmt: { session: Session | null; sessionCount: number };
  __probe: Probe;
};

/** keydown → the next painted frame; caret moves between blanks; stream item switches. */
async function instrument(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as Win;
    const probe: Probe = { lat: [], jumps: [], switches: [], on: true };
    w.__probe = probe;
    const gapOf = () => {
      const s = w.__mmt.session;
      const model = s?.editor.getModel();
      if (!s || !model) return -1;
      const at = model.getOffsetAt(s.editor.getPosition());
      return s.gapRanges.findIndex((r) => r.start <= at && at <= r.end);
    };
    // a new item (a new session): from the last key before it to the
    // first frame painted after it
    let lastKey = 0;
    let seen = w.__mmt.sessionCount;
    const watch = () => {
      if (!probe.on) return;
      if (w.__mmt.sessionCount !== seen) {
        seen = w.__mmt.sessionCount;
        const t0 = lastKey;
        requestAnimationFrame(() =>
          probe.switches.push(performance.now() - t0),
        );
      }
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
    addEventListener(
      "keydown",
      (e) => {
        if (!probe.on) return;
        const t0 = e.timeStamp;
        const gap = gapOf();
        const count = w.__mmt.sessionCount;
        requestAnimationFrame(() => {
          const ch = new MessageChannel();
          ch.port1.onmessage = () => {
            probe.lat.push(performance.now() - t0);
            const now = gapOf();
            if (
              w.__mmt.sessionCount === count &&
              gap >= 0 &&
              now >= 0 &&
              now !== gap
            )
              probe.jumps.push(performance.now() - t0);
          };
          ch.port2.postMessage(0);
        });
        lastKey = t0;
      },
      true,
    );
  });
}

async function probe(page: Page): Promise<Probe> {
  return page.evaluate(() => {
    const p = (window as unknown as Win).__probe;
    p.on = false;
    return p;
  });
}

const pct = (xs: number[], q: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))]!;
};

const paced = (page: Page, actions: Action[]) =>
  typePaced(page, [{ line: 0, actions, endOffset: 0 }], KEY_DELAY);

test.beforeEach(async ({ request }) => {
  await resetUser(request);
});

test("sprint at 160 WPM: keystroke to frame p95 < 16 ms, next item < 100 ms", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto("/?pmode=sprint&stream=6&preset=leetcode&mode=strict&seed=7");
  await expect(page.getByTestId("stream")).toBeVisible();
  await waitForSession(page);
  // the first key starts the stream (focus mode fades the page once)
  await instrument(page);
  for (let i = 0; i < 5; i++) {
    const before = await page.evaluate(
      () => (window as unknown as Win).__mmt.sessionCount,
    );
    const specs = await sessionGapSpecs(page);
    for (const keys of planGaps(specs, PLANNER_PRESETS.leetcode))
      await paced(page, keys);
    await page.waitForFunction(
      (n) => (window as unknown as Win).__mmt.sessionCount > n,
      before,
    );
    await waitForSession(page);
  }
  const p = await probe(page);
  const p95 = pct(p.lat, 0.95);
  console.log(
    `sprint: ${p.lat.length} keys, p50 ${pct(p.lat, 0.5).toFixed(1)} p95 ${p95.toFixed(1)} ms; next item ${p.switches.map((x) => x.toFixed(0)).join(", ")} ms`,
  );
  expect(p.lat.length).toBeGreaterThan(50);
  expect(p95).toBeLessThan(16);
  expect(p.switches).toHaveLength(5);
  for (const s of p.switches) expect(s).toBeLessThan(100);
});

test("cloze at 160 WPM: keystroke to frame p95 < 16 ms, next blank < 100 ms", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto(
    "/?snippet=algo.graph.dijkstra&preset=leetcode&mode=strict&fade=0&seed=5&pmode=cloze&density=high",
  );
  await waitForSession(page);
  const specs = await sessionGapSpecs(page);
  expect(specs.length).toBeGreaterThan(4);
  const keys = planGaps(specs, PLANNER_PRESETS.leetcode);
  // the first key starts the attempt (focus mode fades the page once)
  await paced(page, keys[0]!.slice(0, 1));
  await page.waitForTimeout(400);
  await instrument(page);
  await paced(page, keys[0]!.slice(1));
  // back and forth with Tab once, then the rest
  await page.keyboard.press("Shift+Tab");
  await page.waitForTimeout(KEY_DELAY);
  await page.keyboard.press("Tab");
  await page.waitForTimeout(KEY_DELAY);
  for (const k of keys.slice(1, -1)) await paced(page, k);
  const p = await probe(page);
  const p95 = pct(p.lat, 0.95);
  console.log(
    `cloze: ${p.lat.length} keys, p50 ${pct(p.lat, 0.5).toFixed(1)} p95 ${p95.toFixed(1)} ms; ${p.jumps.length} blank changes, max ${Math.max(...p.jumps).toFixed(1)} ms`,
  );
  expect(p.lat.length).toBeGreaterThan(30);
  expect(p95).toBeLessThan(16);
  // every blank but the last one jumps on (plus the two Tab moves)
  expect(p.jumps.length).toBeGreaterThanOrEqual(specs.length - 2 + 2);
  for (const j of p.jumps) expect(j).toBeLessThan(100);
});
