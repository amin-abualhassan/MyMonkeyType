/** Typing helpers for the smoothness tests and the smooth-typing recording (§6.5). */
import type { Page } from "@playwright/test";
import type { LinePlan } from "./planner.ts";

export type Ed = {
  setValue(v: string): void;
  getModel(): { getFullModelRange(): { getEndPosition(): unknown } };
  setPosition(p: unknown): void;
  focus(): void;
  getScrollTop(): number;
  getLayoutInfo(): { height: number };
};
export type W = {
  __mmt: {
    commits: number;
    session: { editor: Ed; ghost: { editor: Ed }; targetText: string };
  };
};

/**
 * Puts the first `lines` lines of the target in place, as if typed, with
 * the caret at the end of the last one (the planner's next line starts with
 * its Enter).
 */
export async function startAtLine(page: Page, lines: number) {
  await page.evaluate((n) => {
    const s = (window as unknown as W).__mmt.session;
    const text = s.targetText.split("\n").slice(0, n).join("\n");
    s.editor.setValue(text);
    s.editor.setPosition(
      s.editor.getModel().getFullModelRange().getEndPosition(),
    );
    s.editor.focus();
  }, lines);
}

/**
 * Real key presses on a fixed schedule (one key every `interval` ms,
 * measured from the start, so per-key overhead doesn't slow the pace).
 */
export async function typePaced(
  page: Page,
  plans: LinePlan[],
  interval: number,
) {
  // one entry per key: a character to type, or a named key to press
  const keys: { text?: string; key?: string }[] = plans.flatMap((p) =>
    p.actions.flatMap((a): { text?: string; key?: string }[] =>
      a.kind === "type"
        ? [...a.text].map((c) => ({ text: c }))
        : [{ key: a.key }],
    ),
  );
  const start = Date.now();
  for (const [i, k] of keys.entries()) {
    const wait = start + i * interval - Date.now();
    if (wait > 0) await page.waitForTimeout(wait);
    if (k.text !== undefined) await page.keyboard.type(k.text);
    else await page.keyboard.press(k.key!);
  }
}

/** Real key presses for the planner's lines, `delay` ms apart. */
export async function typePlans(page: Page, plans: LinePlan[], delay: number) {
  for (const p of plans) {
    for (const a of p.actions) {
      if (a.kind === "type") await page.keyboard.type(a.text, { delay });
      else await page.keyboard.press(a.key);
      await page.waitForTimeout(delay);
    }
  }
}
