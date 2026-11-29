/**
 * Locked-range (P2-1.1) helpers for the E2E suites: seeded random gap
 * layouts, and typing a layout gap by gap through the harness session with
 * the keystroke planner.
 */
import { expect, type Page } from "@playwright/test";
import { prng } from "../app/src/engine/fade.ts";
import type { Gap } from "../app/src/engine/locked.ts";
import { classifyTokens } from "../app/src/engine/tokens.ts";
import {
  planGaps,
  PLANNER_PRESETS,
  type Action,
  type GapSpec,
} from "./planner.ts";
import { perform, type PresetId } from "./typing.ts";

/** Tokens that may become a gap on their own (never a lone bracket). */
const GAP_CLASSES = new Set([
  "keyword",
  "identifier",
  "parameter",
  "builtin-call",
  "stdlib-call",
  "method-call",
  "number",
  "string",
  "operator",
  "comparison",
]);

/** About `share` of the tokens of `target` as gaps (offsets into the target), seeded. */
export function randomTokenGaps(
  target: string,
  seed: number,
  share = 0.25,
): Gap[] {
  const rand = prng(seed);
  const tokens = classifyTokens(target).filter((t) => GAP_CLASSES.has(t.cls));
  const picked = tokens.filter(() => rand() < share);
  if (picked.length === 0 && tokens.length > 0)
    picked.push(tokens[Math.floor(rand() * tokens.length)]!);
  if (picked.length === 0) {
    // no token may be a gap on its own (a drill's answer `[]`: brackets
    // only): the first line with code is the gap, as cloze does (#220),
    // so there is always something to type (final gate finding)
    let at = 0;
    for (const line of target.split("\n")) {
      const code = line.trim();
      if (code) {
        const start = at + line.indexOf(code);
        return [{ start, end: start + code.length }];
      }
      at += line.length + 1;
    }
  }
  return picked.map((t) => ({ start: t.start, end: t.end }));
}

/** The middle lines of a snippet as one chunk ([first, last], 0-based). */
export function middleLines(target: string): [number, number] {
  const n = target.split("\n").length;
  if (n < 3) return [0, n - 1];
  const len = Math.max(1, Math.round(n / 3));
  const first = Math.floor((n - len) / 2);
  return [first, first + len - 1];
}

type HarnessHandle = {
  session: (o: unknown) => Promise<void>;
  s: {
    layout: { text: string; gaps: Gap[] };
    gapStates: { complete: boolean; evaluation: { status: string } }[];
    gapRanges: { start: number; end: number }[];
    docText: string;
    liveState: { status: string; errors: number; accuracy: number };
    attempt: unknown;
  } | null;
};

export type HarnessOptions = {
  preset: PresetId;
  prefill: string;
  target: string;
  gaps?: Gap[];
  lines?: [number, number];
  mode?: "strict" | "free";
  cloze?: boolean;
};

export async function openHarness(page: Page): Promise<void> {
  await page.goto("/harness.html");
  await page.waitForFunction(() => "__harness" in window);
}

/** Starts a harness session; returns the planner's gap specs for its layout. */
export async function startLayout(
  page: Page,
  o: HarnessOptions,
): Promise<GapSpec[]> {
  await page.evaluate(
    (opts) =>
      (window as unknown as { __harness: HarnessHandle }).__harness.session(
        opts,
      ),
    o,
  );
  const layout = await page.evaluate(
    () =>
      (window as unknown as { __harness: HarnessHandle }).__harness.s!.layout,
  );
  return gapSpecs(layout);
}

export function gapSpecs(layout: { text: string; gaps: Gap[] }): GapSpec[] {
  return layout.gaps.map((g) => {
    const target = layout.text.slice(g.start, g.end);
    const lineStart = g.start === 0 || layout.text[g.start - 1] === "\n";
    const first = target.split("\n")[0] ?? "";
    const next = layout.text[g.end] ?? "";
    return {
      target,
      startIndent: lineStart ? first.length - first.trimStart().length : 0,
      after: next === "\n" ? "" : next,
    };
  });
}

export type LayoutInfo = {
  complete: boolean[];
  errors: number;
  accuracy: number;
  status: string;
  done: boolean;
  doc: string;
};

/** Which session: the harness page's, or the app's (window.__mmt). */
export type SessionSource = "harness" | "app";

export async function layoutInfo(
  page: Page,
  src: SessionSource = "harness",
): Promise<LayoutInfo> {
  return page.evaluate((src) => {
    const w = window as unknown as {
      __harness?: HarnessHandle;
      __mmt?: { session: HarnessHandle["s"] };
    };
    const s = (src === "app" ? w.__mmt!.session : w.__harness!.s)!;
    return {
      complete: s.gapStates.map((g) => g.complete),
      errors: s.liveState.errors,
      accuracy: s.liveState.accuracy,
      status: s.liveState.status,
      done: s.attempt !== null,
      doc: s.docText,
    };
  }, src);
}

/** Gap specs of the session on the page now. */
export async function sessionGapSpecs(
  page: Page,
  src: SessionSource = "app",
): Promise<GapSpec[]> {
  const layout = await page.evaluate((src) => {
    const w = window as unknown as {
      __harness?: HarnessHandle;
      __mmt?: { session: HarnessHandle["s"] };
    };
    const s = (src === "app" ? w.__mmt!.session : w.__harness!.s)!;
    return { text: s.layout.text, gaps: s.layout.gaps };
  }, src);
  return gapSpecs(layout);
}

/** Types every gap with the planner's keys; after each gap it must be complete with no errors. */
export async function typeGaps(
  page: Page,
  specs: readonly GapSpec[],
  preset: PresetId,
  opts: { baselineErrors?: number; src?: SessionSource } = {},
): Promise<LayoutInfo> {
  const src = opts.src ?? "harness";
  const plans: Action[][] = planGaps(specs, PLANNER_PRESETS[preset]);
  for (let k = 0; k < plans.length; k++) {
    await perform(page, plans[k]!);
    const info = await layoutInfo(page, src);
    const where = `gap ${k} ${JSON.stringify(specs[k]!.target)}\n--- doc ---\n${info.doc}`;
    expect(info.errors, `errors after ${where}`).toBe(opts.baselineErrors ?? 0);
    expect(info.complete[k], `gap not complete: ${where}`).toBe(true);
  }
  return layoutInfo(page, src);
}

/**
 * Waits for the app's typing session and focuses it without clicking: a
 * click would move the caret into whichever gap it lands on.
 */
export async function waitForSession(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const h = (window as unknown as { __mmt?: { session: unknown } }).__mmt;
    return Boolean(h?.session);
  });
  await page.evaluate(() =>
    (
      window as unknown as { __mmt: { session: { focus(): void } } }
    ).__mmt.session.focus(),
  );
}
