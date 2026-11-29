/** Helpers to drive the practice page with real key presses. */
import path from "node:path";
import { expect, type Page } from "@playwright/test";
import { buildIndex } from "../app/src/content/indexer.ts";
import type { IndexedSnippet } from "../app/src/content/types.ts";
import {
  flatten,
  planKeys,
  PLANNER_PRESETS,
  type Action,
  type LinePlan,
} from "./planner.ts";

export const PRESETS = ["leetcode", "vscode", "plain"] as const;
export type PresetId = (typeof PRESETS)[number];

export function loadSnippets(): IndexedSnippet[] {
  return buildIndex(path.resolve("content")).snippets;
}

export type SessionInfo = {
  doc: string;
  target: string;
  status: string;
  progress: number;
  errors: number;
  accuracy: number;
  complete: boolean;
  evalStatus: string;
};

type Handle = {
  sessionCount: number;
  session: {
    docText: string;
    targetText: string;
    evaluation: { status: string; progressIndex: number };
    liveState: { status: string; errors: number; accuracy: number };
    attempt: unknown;
  } | null;
};

export async function sessionInfo(page: Page): Promise<SessionInfo> {
  return page.evaluate(() => {
    const s = (window as unknown as { __mmt: Handle }).__mmt.session!;
    return {
      doc: s.docText,
      target: s.targetText,
      status: s.liveState.status,
      progress: s.evaluation.progressIndex,
      errors: s.liveState.errors,
      accuracy: s.liveState.accuracy,
      complete: s.attempt !== null,
      evalStatus: s.evaluation.status,
    };
  });
}

export type OpenOptions = {
  id: string;
  preset: PresetId;
  mode?: "strict" | "free";
  fade?: number;
  prefill?: boolean;
  extra?: Record<string, string>;
};

/** Opens the practice page on a snippet and waits for a fresh editor. */
export async function openSnippet(page: Page, o: OpenOptions): Promise<void> {
  const q = new URLSearchParams({
    snippet: o.id,
    preset: o.preset,
    mode: o.mode ?? "strict",
    fade: String(o.fade ?? 0),
    prefill: o.prefill === false ? "0" : "1",
    seed: "7",
    ...o.extra,
  });
  await page.goto(`/?${q.toString()}`);
  await page.waitForFunction(() => {
    const h = (window as unknown as { __mmt?: Handle }).__mmt;
    return h?.session !== null && h?.session !== undefined;
  });
  await page.locator(".mmt-overlay .monaco-editor").click();
}

export async function perform(page: Page, actions: Action[]): Promise<void> {
  let text = "";
  const flush = async () => {
    if (text) await page.keyboard.type(text);
    text = "";
  };
  for (const a of actions) {
    if (a.kind === "type") text += a.text;
    else {
      await flush();
      await page.keyboard.press(a.key);
    }
  }
  await flush();
}

export function plan(
  snippet: IndexedSnippet,
  preset: PresetId,
  prefill = true,
): LinePlan[] {
  return planAnswer(snippet, snippet.target, preset, prefill);
}

/** Keys for typing `answer` (the target, or one of its accepted alternatives, D2.4). */
export function planAnswer(
  snippet: IndexedSnippet,
  answer: string,
  preset: PresetId,
  prefill = true,
): LinePlan[] {
  // a drill's setup is always shown (never typed)
  const showPrefill =
    (prefill || snippet.kind === "drill") && snippet.prefill !== "";
  const target =
    showPrefill || !snippet.prefill ? answer : `${snippet.prefill}\n${answer}`;
  const first = target.split("\n")[0] ?? "";
  const startIndent = showPrefill ? first.length - first.trimStart().length : 0;
  return planKeys(target, PLANNER_PRESETS[preset], startIndent);
}

/**
 * Types a snippet line by line; after each line the doc must have reached the
 * line's end with no new errors (otherwise it fails right there, with a
 * diff). Fails too when a line makes no progress within `stuckMs`.
 */
export async function typeSnippet(
  page: Page,
  plans: LinePlan[],
  opts: { stuckMs?: number; baselineErrors?: number } = {},
): Promise<SessionInfo> {
  const stuckMs = opts.stuckMs ?? 3000;
  for (const p of plans) {
    const run = perform(page, p.actions);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(new Error(`stuck on line ${p.line} for ${stuckMs}ms`)),
        stuckMs + p.actions.length * 50,
      );
    });
    await Promise.race([run, timeout]).finally(() => clearTimeout(timer));
    const info = await sessionInfo(page);
    const where = `after line ${p.line}\n--- doc ---\n${info.doc}\n--- target line ---\n${info.target.split("\n")[p.line]}`;
    expect(info.errors, `errors ${where}`).toBe(opts.baselineErrors ?? 0);
    if (!info.complete)
      expect(info.progress, `progress ${where}`).toBe(p.endOffset);
  }
  return sessionInfo(page);
}

export { flatten };
