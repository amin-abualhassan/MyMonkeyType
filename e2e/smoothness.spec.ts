/**
 * §6.5 feel and smoothness, with the §10 budgets:
 * - a scripted 120+ WPM run on the 150-line snippet: keystroke to painted
 *   frame p95 < 16 ms and p99 < 25 ms, no long tasks > 50 ms (Long Tasks API
 *   and a Chrome performance trace over CDP), at most 1% dropped frames,
 *   no layout shift, no React commits while typing;
 * - the smooth caret glides and only blinks when idle;
 * - the Monkeytype look keeps the typing line at a fixed height and glides
 *   there, with the ghost layer in exact sync every frame;
 * - a keystroke, a free-mode underline and a strict-mode rejection show on
 *   the frame right after the key, without moving any layout;
 * - moving to the next snippet takes under 150 ms, with a cross-fade.
 */
import { expect, test, type CDPSession, type Page } from "@playwright/test";
import { openSnippet, plan, sessionInfo } from "./typing.ts";
import {
  startAtLine,
  typePaced,
  typePlans,
  type W as Base,
} from "./smooth-helpers.ts";
import {
  H1,
  H2,
  resetUser,
  sessionCount,
  snippet,
  waitForEditor,
} from "./practice-helpers.ts";

const LONG = "e2e.long150";
/** ms between keys: 75 ms = 160 WPM (13.3 chars/s; WPM = chars / 5 per minute) */
const KEY_DELAY = 75;

test.beforeEach(async ({ request }) => {
  await resetUser(request);
});

type W = Base & { __perf: Perf };

type Perf = {
  on: boolean;
  keys: number[];
  lat: number[];
  frames: number[];
  longTasks: number[];
  shifts: number;
  /** what moved, for the failure message */
  shifted: string[];
};

/** Measures every keystroke to its painted frame, frames, long tasks and layout shifts. */
async function instrument(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as W;
    const perf: Perf = {
      on: true,
      keys: [],
      lat: [],
      frames: [],
      longTasks: [],
      shifts: 0,
      shifted: [],
    };
    w.__perf = perf;
    addEventListener(
      "keydown",
      (e) => {
        if (!perf.on) return;
        const t0 = e.timeStamp;
        perf.keys.push(t0);
        // after the next frame has run its rendering (and painted), a task:
        requestAnimationFrame(() => {
          const ch = new MessageChannel();
          ch.port1.onmessage = () => perf.lat.push(performance.now() - t0);
          ch.port2.postMessage(0);
        });
      },
      true,
    );
    new PerformanceObserver((list) => {
      if (!perf.on) return;
      for (const e of list.getEntries()) perf.longTasks.push(e.duration);
    }).observe({ type: "longtask" });
    new PerformanceObserver((list) => {
      if (!perf.on) return;
      // every shift counts, even right after input
      for (const entry of list.getEntries()) {
        const e = entry as unknown as {
          value: number;
          sources: {
            node: Element | null;
            previousRect: DOMRectReadOnly;
            currentRect: DOMRectReadOnly;
          }[];
        };
        // Inside the editor, the caret glide (Monaco animates its top/left)
        // and Monaco's emulated scrolling of the lines layer are the
        // intended motion; Chrome can't tell them from a layout shift.
        // Anything else that moves is a real shift.
        const outside = e.sources.filter(
          (s) => !s.node?.parentElement?.closest(".mmt-editor-stack"),
        );
        if (outside.length === 0) continue;
        perf.shifts += e.value;
        for (const src of outside) {
          const n = src.node;
          const what = n
            ? `${n.nodeName.toLowerCase()}.${String((n as Element).className ?? "").slice(0, 60)}`
            : "?";
          const r = (x: DOMRectReadOnly) =>
            [x.x, x.y, x.width, x.height].map(Math.round).join(",");
          perf.shifted.push(
            `${what} ${r(src.previousRect)} -> ${r(src.currentRect)}`,
          );
        }
      }
    }).observe({ type: "layout-shift" });
    let last = performance.now();
    const loop = (t: number) => {
      perf.frames.push(t - last);
      last = t;
      if (perf.on) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
}

async function startTrace(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const events: TraceEvent[] = [];
  cdp.on("Tracing.dataCollected", (e) =>
    events.push(...(e.value as unknown as TraceEvent[])),
  );
  await cdp.send("Tracing.start", {
    categories: "devtools.timeline,disabled-by-default-devtools.timeline",
    transferMode: "ReportEvents",
  });
  return { cdp, events };
}

type TraceEvent = {
  name: string;
  ph: string;
  pid: number;
  tid: number;
  dur?: number;
  args?: { name?: string };
};

/** Main-thread tasks longer than 50 ms in the renderer, from the trace. */
async function endTrace(t: { cdp: CDPSession; events: TraceEvent[] }) {
  const done = new Promise((r) => t.cdp.once("Tracing.tracingComplete", r));
  await t.cdp.send("Tracing.end");
  await done;
  const mains = new Set(
    t.events
      .filter(
        (e) => e.name === "thread_name" && e.args?.name === "CrRendererMain",
      )
      .map((e) => `${e.pid}:${e.tid}`),
  );
  const tasks = t.events.filter(
    (e) =>
      e.ph === "X" && e.name === "RunTask" && mains.has(`${e.pid}:${e.tid}`),
  );
  return {
    tasks: tasks.length,
    long: tasks.filter((e) => (e.dur ?? 0) > 50_000).map((e) => e.dur! / 1000),
  };
}

const pct = (xs: number[], q: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))]!;
};

test("120+ WPM on 150 lines: keystroke to frame, long tasks, dropped frames, no layout shift, no React commits", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await openSnippet(page, { id: LONG, preset: "leetcode" });
  const plans = plan(snippet(LONG), "leetcode");
  // start below the 350-character line (horizontal scrolling has its own tests)
  const from = 5;
  await startAtLine(page, from);
  // the first key starts the attempt (focus mode fades the page: one commit)
  await page.keyboard.press("Enter");
  await page.waitForTimeout(400);
  const commitsBefore = await page.evaluate(
    () => (window as unknown as W).__mmt.commits,
  );
  await instrument(page);
  const trace = await startTrace(page);

  const first = plans[from]!;
  await typePaced(
    page,
    [
      { ...first, actions: first.actions.slice(1) },
      ...plans.slice(from + 1, from + 13),
    ],
    KEY_DELAY,
  );
  await page.waitForTimeout(300);

  const perf = await page.evaluate(() => {
    const w = window as unknown as W;
    w.__perf.on = false;
    return { ...w.__perf, commits: w.__mmt.commits };
  });
  const tr = await endTrace(trace);
  const info = await sessionInfo(page);
  expect(info.errors, "typed without mistakes").toBe(0);

  const wpm =
    perf.keys.length / 5 / ((perf.keys.at(-1)! - perf.keys[0]!) / 60_000);
  const frameMs = 1000 / 60;
  // a frame interval of n frames means n - 1 frames were dropped
  const slots = perf.frames
    .slice(1)
    .map((d) => Math.max(1, Math.round(d / frameMs)));
  const dropped = slots.reduce((n, s) => n + s - 1, 0);
  const totalFrames = slots.reduce((n, s) => n + s, 0);
  const report = {
    keys: perf.keys.length,
    wpm: Math.round(wpm),
    p50: pct(perf.lat, 0.5).toFixed(1),
    p95: pct(perf.lat, 0.95).toFixed(1),
    p99: pct(perf.lat, 0.99).toFixed(1),
    max: Math.max(...perf.lat).toFixed(1),
    droppedPct: ((dropped / totalFrames) * 100).toFixed(2),
    longTasks: perf.longTasks,
    traceTasks: tr.tasks,
    traceLong: tr.long,
    shifts: perf.shifts,
    commits: perf.commits - commitsBefore,
  };
  console.log(JSON.stringify(report));

  expect(wpm).toBeGreaterThanOrEqual(120);
  expect(perf.lat.length).toBe(perf.keys.length);
  expect(pct(perf.lat, 0.95)).toBeLessThan(16);
  expect(pct(perf.lat, 0.99)).toBeLessThan(25);
  expect(perf.longTasks.filter((d) => d > 50)).toEqual([]);
  expect(tr.tasks).toBeGreaterThan(100);
  expect(tr.long).toEqual([]);
  expect(dropped / totalFrames).toBeLessThanOrEqual(0.01);
  expect(perf.shifts, perf.shifted.slice(0, 10).join("\n")).toBe(0);
  expect(perf.commits - commitsBefore, "React commits while typing").toBe(0);
});

test("smooth caret glides between positions and blinks only when idle", async ({
  page,
}) => {
  await openSnippet(page, { id: LONG, preset: "leetcode" });
  const plans = plan(snippet(LONG), "leetcode");
  await startAtLine(page, 5);
  const cursor = page.locator(".mmt-overlay .cursor");
  await expect(cursor).toHaveCSS("transition-duration", /0\.085s/);
  // idle before the first key: blinking
  await expect(cursor).toHaveCSS("animation-name", "mmt-caret-blink");

  // type a line, then watch the caret every frame while Enter moves it
  // from the end of that line to the start of the next
  await typePlans(page, [plans[5]!], 30);
  await page.waitForTimeout(200);
  expect(plans[6]!.actions[0]).toEqual({ kind: "key", key: "Enter" });
  const watch = page.evaluate(
    () =>
      new Promise<{ x: number; y: number }[]>((resolve) => {
        const el = document.querySelector(".mmt-overlay .cursor")!;
        const pts: { x: number; y: number }[] = [];
        const loop = () => {
          const r = el.getBoundingClientRect();
          pts.push({ x: r.left, y: r.top });
          if (pts.length < 24) requestAnimationFrame(loop);
          else resolve(pts);
        };
        requestAnimationFrame(loop);
      }),
  );
  await page.keyboard.press("Enter");
  const pts = await watch;
  const start = pts[0]!;
  const end = pts.at(-1)!;
  const distance = Math.hypot(end.x - start.x, end.y - start.y);
  expect(distance).toBeGreaterThan(100);
  const steps = pts
    .slice(1)
    .map((p, i) => Math.hypot(p.x - pts[i]!.x, p.y - pts[i]!.y));
  // it glides: no frame covers the whole way, and the move spans 3+ frames
  expect(Math.max(...steps)).toBeLessThan(distance * 0.75);
  expect(steps.filter((d) => d > 0.5).length).toBeGreaterThanOrEqual(3);

  // while typing the caret doesn't blink; after a second idle it does
  await typePlans(
    page,
    [{ ...plans[6]!, actions: plans[6]!.actions.slice(1) }],
    30,
  );
  await expect(cursor).toHaveCSS("animation-name", "none");
  await expect(cursor).toHaveCSS("opacity", "1");
  await page.waitForTimeout(1200);
  await expect(cursor).toHaveCSS("animation-name", "mmt-caret-blink");
});

test("Monkeytype look: the typing line stays put, the view glides, the ghost scrolls in step", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await openSnippet(page, { id: LONG, preset: "leetcode" });
  const plans = plan(snippet(LONG), "leetcode");
  await startAtLine(page, 5);
  const record = page.evaluate(
    () =>
      new Promise<{ o: number; g: number; od: string; gd: string }[]>(
        (resolve) => {
          const s = (window as unknown as W).__mmt.session;
          const oc = document.querySelector(
            ".mmt-overlay .lines-content",
          ) as HTMLElement;
          const gc = document.querySelector(
            ".mmt-ghost-underlay .lines-content",
          ) as HTMLElement;
          const out: { o: number; g: number; od: string; gd: string }[] = [];
          const t0 = performance.now();
          const loop = () => {
            out.push({
              o: s.editor.getScrollTop(),
              g: s.ghost.editor.getScrollTop(),
              od: `${oc.style.top}|${oc.style.transform}`,
              gd: `${gc.style.top}|${gc.style.transform}`,
            });
            if (
              !(window as unknown as { __stopRec?: boolean }).__stopRec &&
              performance.now() - t0 < 120_000
            )
              requestAnimationFrame(loop);
            else resolve(out);
          };
          requestAnimationFrame(loop);
        },
      ),
  );
  await typePlans(page, plans.slice(5, 28), 15);
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    (window as unknown as { __stopRec?: boolean }).__stopRec = true;
  });
  const frames = await record;
  const tops = frames.map((f) => f.o);
  expect(Math.max(...tops), "it scrolled").toBeGreaterThan(200);
  // ghost and editor show the same scroll position on every frame
  expect(frames.filter((f) => f.o !== f.g || f.od !== f.gd)).toEqual([]);
  // the view glides: never more than a line per frame
  const steps = tops.slice(1).map((t, i) => Math.abs(t - tops[i]!));
  expect(Math.max(...steps)).toBeLessThanOrEqual(32);
  expect(steps.filter((s) => s > 0 && s < 32).length).toBeGreaterThan(10);

  // after settling, the typing line sits a third of the way down
  await page.waitForTimeout(400);
  const where = await page.evaluate(() => {
    const s = (window as unknown as W).__mmt.session;
    const cur = document
      .querySelector(".mmt-overlay .cursor")!
      .getBoundingClientRect();
    const box = document
      .querySelector(".mmt-overlay .monaco-editor")!
      .getBoundingClientRect();
    return {
      y: cur.top - box.top,
      height: s.editor.getLayoutInfo().height,
    };
  });
  const want = (where.height - 32) * 0.33;
  expect(Math.abs(where.y - want)).toBeLessThanOrEqual(16);
});

test("a short snippet that fits never scrolls", async ({ page }) => {
  await openSnippet(page, { id: "e2e.h3", preset: "leetcode" });
  const tops: number[] = [];
  for (const p of plan(snippet("e2e.h3"), "leetcode")) {
    await typePlans(page, [p], 0);
    tops.push(
      await page.evaluate(() =>
        (window as unknown as W).__mmt.session.editor.getScrollTop(),
      ),
    );
  }
  // (the last line completes the snippet: its editor is gone and reports -1)
  const live = tops.slice(0, -1);
  expect(live, "scrollTop after each line").toEqual(live.map(() => 0));
});

/** What the page showed on the frame right after the next key. */
async function afterNextFrame(page: Page, probe: string) {
  await page.evaluate((code) => {
    const w = window as unknown as { __probe: Promise<unknown> };
    w.__probe = new Promise((resolve) => {
      addEventListener(
        "keydown",
        () =>
          requestAnimationFrame(() => {
            const ch = new MessageChannel();
            ch.port1.onmessage = () => resolve(new Function(code)());
            ch.port2.postMessage(0);
          }),
        { capture: true, once: true },
      );
    });
  }, probe);
}

test("a keystroke, a free-mode underline and a strict rejection show on the next frame, with no layout shift", async ({
  page,
}) => {
  await openSnippet(page, { id: H1, preset: "leetcode", mode: "free" });
  await afterNextFrame(
    page,
    `return [...document.querySelectorAll(".mmt-overlay .view-line")].map((l) => l.textContent).join("\\n")`,
  );
  await page.keyboard.type("t");
  const shown = await page.evaluate(
    () => (window as unknown as { __probe: Promise<string> }).__probe,
  );
  // Monaco renders spaces as no-break spaces
  expect(
    shown.replace(new RegExp(String.fromCharCode(160), "g"), " "),
  ).toContain("    t");

  await afterNextFrame(
    page,
    `return document.querySelectorAll(".mmt-overlay .mmt-typed-error").length`,
  );
  await page.keyboard.type("Q");
  expect(
    await page.evaluate(
      () => (window as unknown as { __probe: Promise<number> }).__probe,
    ),
  ).toBeGreaterThan(0);

  // strict: the rejected key flashes the caret and moves nothing
  await openSnippet(page, { id: H1, preset: "leetcode", mode: "strict" });
  await page.keyboard.type("to");
  const boxes = () =>
    page.evaluate(() =>
      ["app-header", "preset-bar", "live-row", "typing-editor"].map((id) => {
        const r = document
          .querySelector(`[data-testid="${id}"]`)!
          .getBoundingClientRect();
        return [r.x, r.y, r.width, r.height].map(Math.round).join(",");
      }),
    );
  const before = await boxes();
  await instrument(page);
  await afterNextFrame(
    page,
    `return document.querySelector(".mmt-editor-stack").classList.contains("mmt-flash")`,
  );
  await page.keyboard.type("Q");
  expect(
    await page.evaluate(
      () => (window as unknown as { __probe: Promise<boolean> }).__probe,
    ),
  ).toBe(true);
  await page.waitForTimeout(300);
  expect(await boxes()).toEqual(before);
  expect(
    await page.evaluate(() => (window as unknown as W).__perf.shifts),
  ).toBe(0);
});

test("the next snippet is ready in under 150 ms, cross-faded in", async ({
  page,
}) => {
  await page.goto(`/?ids=${H1},${H2}&preset=leetcode&mode=strict&fade=0`);
  await waitForEditor(page);
  for (let i = 0; i < 2; i++) {
    // h1 is short: type it, then go on
    const target = (await sessionInfo(page)).target;
    await page.keyboard.type(target.split("\n")[0]!.trimStart());
    await page.keyboard.press("Enter");
    await page.keyboard.type("return total");
    await expect(page.getByTestId("attempt-result")).toBeVisible();
    if (i === 1) break;
    const count = await sessionCount(page);
    await page.evaluate(() => {
      const w = window as unknown as { __next: number };
      document
        .querySelector('[data-testid="btn-next"]')!
        .addEventListener("click", () => (w.__next = performance.now()), {
          capture: true,
        });
    });
    await page.getByTestId("btn-next").click();
    await expect.poll(() => sessionCount(page)).toBeGreaterThan(count);
    const ms = await page.evaluate(() => {
      const w = window as unknown as {
        __next: number;
        __mmt: { readyMs: number };
      };
      return w.__mmt.readyMs - w.__next;
    });
    console.log(`next snippet ready in ${ms.toFixed(0)} ms`);
    expect(ms).toBeLessThan(150);
    await expect(page.getByTestId("attempt")).toHaveCSS(
      "animation-name",
      "mmt-fade-in",
    );
    break;
  }
});
