/**
 * Question track S4: the smoothness budget in the answer inputs. Typed at
 * 160 WPM (a key every 75 ms), keystroke to the next painted frame p95 under
 * 16 ms, in the code editor (write) and in the value input (predict).
 */
import { expect, test, type Page } from "@playwright/test";
import { resetUser } from "./practice-helpers.ts";

const KEY_DELAY = 75;

type Win = { __lat: number[] };

async function instrument(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as Win;
    w.__lat = [];
    addEventListener(
      "keydown",
      (e) => {
        const t0 = e.timeStamp;
        requestAnimationFrame(() => {
          // after the frame is painted: the same probe as smoothness-modes.spec.ts
          const ch = new MessageChannel();
          ch.port1.onmessage = () => w.__lat.push(performance.now() - t0);
          ch.port2.postMessage(0);
        });
      },
      { capture: true },
    );
  });
}

async function paced(page: Page, text: string) {
  const start = Date.now();
  for (const [i, c] of [...text].entries()) {
    const wait = start + i * KEY_DELAY - Date.now();
    if (wait > 0) await page.waitForTimeout(wait);
    if (c === "\n") await page.keyboard.press("Enter");
    else await page.keyboard.type(c);
  }
}

const pct = (xs: number[], q: number) =>
  [...xs].sort((a, b) => a - b)[Math.floor(xs.length * q)]!;

test.beforeEach(async ({ request }) => {
  await resetUser(request);
});

test("code editor at 160 WPM: keystroke to frame p95 < 16 ms", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto(
    "/?pmode=questions&qid=pattern.complement-map.w1&preset=vscode",
  );
  await page.locator("[data-testid=q-code] .monaco-editor").click();
  await page.waitForTimeout(300);
  await instrument(page);
  await paced(
    page,
    "def two_sum(nums, target):\nseen = {}\nfor i, num in enumerate(nums):\nif target - num in seen:\n",
  );
  await page.waitForTimeout(200);
  const lat = await page.evaluate(() => (window as unknown as Win).__lat);
  const p95 = pct(lat, 0.95);
  console.log(
    `answer editor: ${lat.length} keys, p50 ${pct(lat, 0.5).toFixed(1)} p95 ${p95.toFixed(1)} ms`,
  );
  expect(lat.length).toBeGreaterThan(60);
  expect(p95).toBeLessThan(16);
});

test("value input at 160 WPM: keystroke to frame p95 < 16 ms", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.goto("/?pmode=questions&qid=py.heapq.max-heap.p1");
  await expect(page.getByTestId("q-value")).toBeFocused();
  await instrument(page);
  await paced(page, "[-8, -5, -1, 'a string', (1, 2), {3: 4}]");
  await page.waitForTimeout(200);
  const lat = await page.evaluate(() => (window as unknown as Win).__lat);
  const p95 = pct(lat, 0.95);
  console.log(
    `value input: ${lat.length} keys, p50 ${pct(lat, 0.5).toFixed(1)} p95 ${p95.toFixed(1)} ms`,
  );
  expect(lat.length).toBeGreaterThan(30);
  expect(p95).toBeLessThan(16);
});
