/**
 * P2-1.1 locked ranges, through the harness's typing session: random gap
 * layouts typed by the planner in every editor preset, edits to locked text
 * rejected (and never counted), gap navigation with Tab / Shift+Tab, completed
 * gaps locked in strict mode, and locked text kept in place while a gap is
 * unfinished.
 */
import { expect, test, type Page } from "@playwright/test";
import {
  gapSpecs,
  layoutInfo,
  middleLines,
  openHarness,
  randomTokenGaps,
  sessionGapSpecs,
  startLayout,
  typeGaps,
  waitForSession,
} from "./gaps.ts";
import { PLANNER_PRESETS, planGaps } from "./planner.ts";
import { loadSnippets, perform, PRESETS } from "./typing.ts";

const SAMPLES = [
  "algo.graph.dijkstra",
  "ds.min-stack",
  "gotcha.grid-aliasing",
  "lc.trapping-rain-water",
  "py.heapq.tiebreak",
];
const snippets = loadSnippets().filter((s) => SAMPLES.includes(s.id));

test("the sample snippets are there", () => {
  expect(snippets.map((s) => s.id).sort()).toEqual([...SAMPLES].sort());
});

for (const preset of PRESETS) {
  test.describe(`preset ${preset}`, () => {
    snippets.forEach((s, i) => {
      test(`token gaps: ${s.id}`, async ({ page }) => {
        await openHarness(page);
        const specs = await startLayout(page, {
          preset,
          prefill: s.prefill,
          target: s.target,
          gaps: randomTokenGaps(s.target, 100 + i),
        });
        expect(specs.length).toBeGreaterThan(0);
        const info = await typeGaps(page, specs, preset);
        expect(info.done).toBe(true);
        expect(info.accuracy).toBe(1);
      });

      test(`chunk: ${s.id}`, async ({ page }) => {
        await openHarness(page);
        const specs = await startLayout(page, {
          preset,
          prefill: s.prefill,
          target: s.target,
          lines: middleLines(s.target),
        });
        expect(specs).toHaveLength(1);
        const info = await typeGaps(page, specs, preset);
        expect(info.done).toBe(true);
        expect(info.accuracy).toBe(1);
      });
    });
  });
}

// a small layout: "foo" and "c" are gaps, everything else locked
const TARGET = "a = foo(b, c)\nreturn a";
const GAPS = [
  { start: 4, end: 7 },
  { start: 11, end: 12 },
];

type Probe = {
  caret: number;
  ranges: { start: number; end: number }[];
  doc: string;
};

async function probe(page: Page): Promise<Probe> {
  return page.evaluate(() => {
    const s = (
      window as unknown as {
        __harness: {
          s: {
            editor: {
              getModel(): {
                getOffsetAt(p: unknown): number;
                getValue(): string;
              };
              getPosition(): unknown;
            };
            gapRanges: { start: number; end: number }[];
          };
        };
      }
    ).__harness.s;
    const m = s.editor.getModel();
    return {
      caret: m.getOffsetAt(s.editor.getPosition()),
      ranges: s.gapRanges.map((r) => ({ ...r })),
      doc: m.getValue(),
    };
  });
}

test("edits touching locked text are rejected and not counted", async ({
  page,
}) => {
  await openHarness(page);
  await startLayout(page, {
    preset: "leetcode",
    prefill: "",
    target: TARGET,
    gaps: GAPS,
    mode: "free",
  });
  const before = await probe(page);
  expect(before.doc).toBe("a = (b, )\nreturn a");
  // Backspace at the start of the empty first gap would delete locked text
  await page.keyboard.press("Backspace");
  // select everything and type over it
  await page.keyboard.press("Control+a");
  await page.keyboard.type("x");
  const after = await probe(page);
  expect(after.doc).toBe(before.doc);
  const info = await layoutInfo(page);
  expect(info.errors).toBe(0);
});

test("the caret stays inside gaps; Home and End stop at the gap's edges", async ({
  page,
}) => {
  await openHarness(page);
  await startLayout(page, {
    preset: "leetcode",
    prefill: "",
    target: TARGET,
    gaps: GAPS,
  });
  await page.keyboard.type("fo");
  await page.keyboard.press("Home");
  let p = await probe(page);
  expect(p.caret).toBe(p.ranges[0]!.start);
  await page.keyboard.press("End");
  p = await probe(page);
  expect(p.caret).toBe(p.ranges[0]!.end);
  await page.keyboard.press("ArrowDown");
  p = await probe(page);
  expect(p.caret).toBeGreaterThanOrEqual(p.ranges[0]!.start);
  expect(p.caret).toBeLessThanOrEqual(p.ranges[0]!.end);
});

for (const mode of ["free", "strict"] as const) {
  test(`gap navigation, ${mode} mode: auto jump, Shift+Tab back, Tab forward`, async ({
    page,
  }) => {
    await openHarness(page);
    await startLayout(page, {
      preset: "leetcode",
      prefill: "",
      target: TARGET,
      gaps: GAPS,
      mode,
    });
    await page.keyboard.type("foo");
    // complete: the caret jumped to the second gap
    let p = await probe(page);
    expect(p.caret).toBe(p.ranges[1]!.start);
    await page.keyboard.press("Shift+Tab");
    p = await probe(page);
    expect(p.caret).toBe(p.ranges[0]!.end);
    // a completed gap: editable in free mode, locked in strict mode
    await page.keyboard.press("Backspace");
    p = await probe(page);
    if (mode === "strict") {
      expect(p.doc).toBe("a = foo(b, )\nreturn a");
    } else {
      expect(p.doc).toBe("a = fo(b, )\nreturn a");
      await page.keyboard.type("o");
      p = await probe(page);
      // completing it again jumps forward on its own
      expect(p.caret).toBe(p.ranges[1]!.start);
      await page.keyboard.press("Shift+Tab");
    }
    // Tab at the end of a completed gap jumps to the next one
    await page.keyboard.press("Tab");
    p = await probe(page);
    expect(p.caret).toBe(p.ranges[1]!.start);
    await page.keyboard.type("c");
    const info = await layoutInfo(page);
    expect(info.done).toBe(true);
    expect(info.errors).toBe(0);
  });
}

test("Tab still indents inside a gap that needs it", async ({ page }) => {
  await openHarness(page);
  const target = "def f(x):\n    if x:\n        return 1\n    return 0";
  const specs = await startLayout(page, {
    preset: "plain",
    prefill: "",
    target,
    lines: [1, 2],
  });
  // the plain preset doesn't auto-indent: the planner presses Tab to indent
  const keys = planGaps(specs, PLANNER_PRESETS.plain)[0]!;
  expect(keys.some((a) => a.kind === "key" && a.key === "Tab")).toBe(true);
  await perform(page, keys);
  const info = await layoutInfo(page);
  expect(info.done).toBe(true);
  expect(info.errors).toBe(0);
});

test("locked text after an unfinished gap stays where it belongs", async ({
  page,
}) => {
  await openHarness(page);
  await startLayout(page, {
    preset: "leetcode",
    prefill: "",
    target: "x = alpha + beta\ny = 1",
    gaps: [{ start: 4, end: 9 }],
  });
  await page.keyboard.type("al");
  // the line renders as wide as the finished one: "+ beta" hasn't moved
  const widths = await page.evaluate(() => {
    const lines = [
      ...document.querySelectorAll("#session .mmt-overlay .view-line"),
    ];
    const ghost = [
      ...document.querySelectorAll("#session .mmt-ghost-underlay .view-line"),
    ];
    const w = (el: Element | undefined) =>
      el
        ? (el.firstElementChild as HTMLElement).getBoundingClientRect().width
        : 0;
    const top = (el: Element) => (el as HTMLElement).style.top;
    const first = lines.find((l) => l.textContent?.startsWith("x ="));
    const ghostFirst = ghost.find((l) => top(l) === (first ? top(first) : ""));
    return { overlay: w(first), ghost: w(ghostFirst) };
  });
  expect(Math.abs(widths.overlay - widths.ghost)).toBeLessThan(1);
});

test("a chunk keeps the locked lines below it in place while lines are missing", async ({
  page,
}) => {
  await openHarness(page);
  const target = "a = 1\nb = 2\nc = 3\nd = 4";
  await startLayout(page, {
    preset: "leetcode",
    prefill: "",
    target,
    lines: [1, 2],
  });
  const tops = async () =>
    page.evaluate(() => {
      const find = (sel: string) =>
        [...document.querySelectorAll(sel)].find((l) =>
          l.textContent?.startsWith("d = 4"),
        ) as HTMLElement | undefined;
      const o = find("#session .mmt-overlay .view-line");
      const g = find("#session .mmt-ghost-underlay .view-line");
      return {
        overlay: o?.getBoundingClientRect().top ?? -1,
        ghost: g?.getBoundingClientRect().top ?? -2,
      };
    });
  // within 1px, the ghost-alignment criterion of §4.4
  let t = await tops();
  expect(Math.abs(t.overlay - t.ghost)).toBeLessThanOrEqual(1);
  await page.keyboard.type("b = 2");
  t = await tops();
  expect(Math.abs(t.overlay - t.ghost)).toBeLessThanOrEqual(1);
  await page.keyboard.press("Enter");
  await page.keyboard.type("c = 3");
  const info = await layoutInfo(page);
  expect(info.done).toBe(true);
});

test("gap specs come from the layout", () => {
  const specs = gapSpecs({
    text: "    if lo <= hi:\n        x()",
    gaps: [
      { start: 7, end: 15 },
      { start: 17, end: 28 },
    ],
  });
  expect(specs).toEqual([
    { target: "lo <= hi", startIndent: 0, after: ":" },
    { target: "        x()", startIndent: 8, after: "" },
  ]);
});

// review finding: moving past an auto-inserted closer completes a gap with
// no edit; the attempt must finish (or the caret jump on), not get stuck
for (const mode of ["strict", "free"] as const) {
  test(`${mode}: End past an auto-inserted closer finishes the gap`, async ({
    page,
  }) => {
    await openHarness(page);
    const target = "heapq.heappush(h, (d, v))\nx = 1";
    // one gap: the arguments
    await startLayout(page, {
      preset: "leetcode",
      prefill: "",
      target,
      gaps: [{ start: 15, end: 24 }],
      mode,
    });
    await page.keyboard.type("h, (d, v");
    let info = await layoutInfo(page);
    expect(info.done).toBe(false);
    await page.keyboard.press("End");
    info = await layoutInfo(page);
    expect(info.done).toBe(true);
    expect(info.errors).toBe(0);

    // two gaps: the caret goes on to the next one
    await startLayout(page, {
      preset: "leetcode",
      prefill: "",
      target,
      gaps: [
        { start: 15, end: 24 },
        { start: 30, end: 31 },
      ],
      mode,
    });
    await page.keyboard.type("h, (d, v");
    await page.keyboard.press("End");
    info = await layoutInfo(page);
    expect(info.complete).toEqual([true, false]);
    await page.keyboard.type("1");
    info = await layoutInfo(page);
    expect(info.done).toBe(true);
  });
}

// content gate finding: the editor auto-closes a bracket typed just before a
// closing quote (as VS Code does); inside a string that closer is never the
// target's, so it is dropped, and the right key isn't counted wrong
for (const mode of ["strict", "free"] as const) {
  test(`${mode}: brackets inside strings type as they are`, async ({
    page,
  }) => {
    await openHarness(page);
    const target = 'pairs = {")": "(", "]": "["}\nprint("(a)", f(x), "()")';
    await startLayout(page, {
      preset: "leetcode",
      prefill: "",
      target,
      gaps: [{ start: 0, end: target.length }],
      mode,
    });
    const [one, two] = target.split("\n") as [string, string];
    await page.keyboard.type(one);
    await page.keyboard.press("Enter");
    await page.keyboard.type(two);
    const info = await layoutInfo(page);
    expect(info.errors).toBe(0);
    expect(info.doc).toBe(target);
    expect(info.done).toBe(true);
  });
}

// content gate findings: a gap's closer typed right before an identical
// locked closer must go into the gap (the editor types over closers); an
// f-string at the end of a gap arrives as two change events
test("a blank ending right before a locked closer (cloze, strict)", async ({
  page,
}) => {
  await page.goto(
    "/?snippet=algo.graph.dijkstra&preset=leetcode&mode=strict&fade=0&seed=13&pmode=cloze",
  );
  await waitForSession(page);
  const specs = await sessionGapSpecs(page, "app");
  expect(specs.some((g) => g.target === "(v, w)" && g.after === ")")).toBe(
    true,
  );
  const info = await typeGaps(page, specs, "leetcode", { src: "app" });
  expect(info.done).toBe(true);
  expect(info.errors).toBe(0);
});

for (const mode of ["strict", "free"] as const) {
  test(`${mode}: an f-string gap before locked text`, async ({ page }) => {
    await openHarness(page);
    const target = 'x = "".join(f"{len(s)}#{s}" for s in strs)\ny = 1';
    const start = target.indexOf('f"');
    const specs = await startLayout(page, {
      preset: "leetcode",
      prefill: "",
      target,
      gaps: [{ start, end: target.indexOf(" for") }],
      mode,
    });
    const info = await typeGaps(page, specs, "leetcode");
    expect(info.done).toBe(true);
    expect(info.errors).toBe(0);
  });
}
