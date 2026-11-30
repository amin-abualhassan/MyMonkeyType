/**
 * Shared setup for the M4 practice specs: four test-only snippets under
 * e2e/fixtures/content/algorithms/e2e-hist (h1..h4) with a known history, so
 * every filter and sort has an answer worked out by hand (see FIXTURES).
 */
import { existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import {
  expect,
  type APIRequestContext,
  type Locator,
  type Page,
} from "@playwright/test";
import { buildIndex } from "../app/src/content/indexer.ts";
import type { ContentIndex } from "../app/src/content/types.ts";
import {
  defaultUser,
  type AttemptRecord,
  type UserState,
} from "../app/src/data/schema.ts";
import { E2E_CONTENT_DIR, E2E_DATA_DIR } from "../playwright.config.ts";

export const H1 = "e2e.h1";
export const H2 = "e2e.h2";
export const H3 = "e2e.h3";
export const H4 = "e2e.h4";
export const ALL_H = [H1, H2, H3, H4];

/** Only the fixtures, every one of them in the session. */
export const SCOPE = "path=algorithms/e2e-hist&size=all";

const DAY = 24 * 60 * 60 * 1000;

/**
 * The fixtures and their history (worked out by hand for the specs):
 *
 * | id | title   | diff   | lines | chars | history                                     |
 * |----|---------|--------|-------|-------|---------------------------------------------|
 * | h1 | Delta   | medium | 2     | 26    | 3 clean attempts 4..2 days ago, cpm up (improving), mastered 0, best 8 s |
 * | h2 | Alpha   | easy   | 1     | 16    | 3 attempts 22..20 days ago, acc 80/85/70, cpm down (declining), 5 errors + 1 hint each, text changed since |
 * | h3 | Charlie | hard   | 13    | 216   | 1 attempt 40 days ago, acc 90, cpm 150, 2 errors |
 * | h4 | Bravo   | hard   | 9     | 157   | never practised; variant of h3                |
 *
 * h1 has a prompt, prefill, notes and LeetCode #9001; h2 is #9002 and its
 * code contains `zebra_count`; h3 has notes.
 */
export function fixtureHistory(now: number): AttemptRecord[] {
  const ix = scratchIndex();
  const hash = (id: string) => ix.snippets.find((s) => s.id === id)!.hash;
  const at = (
    id: string,
    snippetId: string,
    daysAgo: number,
    o: {
      accuracy: number;
      cpm: number;
      activeMs: number;
      errors: number;
      hints: number;
      contentHash?: string;
    },
  ): AttemptRecord => {
    const finished = now - daysAgo * DAY;
    return {
      v: 1,
      id,
      snippetId,
      contentHash: o.contentHash ?? hash(snippetId),
      sessionId: null,
      startedAt: new Date(finished - o.activeMs).toISOString(),
      finishedAt: new Date(finished).toISOString(),
      completed: true,
      submittedWithMistakes: false,
      mistakesLeft: 0,
      fadeLevel: 0,
      fadeSeed: 1,
      mistakeMode: "strict",
      editorPresetId: "leetcode",
      usedPrefill: true,
      activeMs: o.activeMs,
      effectiveChars: 100,
      cpm: o.cpm,
      wpm: o.cpm / 5,
      keystrokes: 100,
      contentKeystrokes: 100,
      correctKeystrokes: Math.round(100 * o.accuracy),
      accuracy: o.accuracy,
      backspaces: 0,
      pasteAttempts: 0,
      errors: Array.from({ length: o.errors }, (_, i) => ({
        line: 0,
        col: i,
        expected: "a",
        typed: "b",
        at: i * 100,
      })),
      hesitations: [],
      hints: Array.from({ length: o.hints }, () => ({
        line: 0,
        col: 0,
        kind: "token" as const,
      })),
      timePerLine: [],
    };
  };
  const stale = { contentHash: "0000stale" };
  return [
    at("e2e-h1-a1", H1, 4, {
      accuracy: 1,
      cpm: 200,
      activeMs: 10_000,
      errors: 0,
      hints: 0,
    }),
    at("e2e-h1-a2", H1, 3, {
      accuracy: 0.98,
      cpm: 220,
      activeMs: 9_000,
      errors: 0,
      hints: 0,
    }),
    at("e2e-h1-a3", H1, 2, {
      accuracy: 0.99,
      cpm: 240,
      activeMs: 8_000,
      errors: 0,
      hints: 0,
    }),
    at("e2e-h2-a1", H2, 22, {
      accuracy: 0.8,
      cpm: 300,
      activeMs: 20_000,
      errors: 5,
      hints: 1,
      ...stale,
    }),
    at("e2e-h2-a2", H2, 21, {
      accuracy: 0.85,
      cpm: 250,
      activeMs: 20_000,
      errors: 5,
      hints: 1,
      ...stale,
    }),
    at("e2e-h2-a3", H2, 20, {
      accuracy: 0.7,
      cpm: 200,
      activeMs: 20_000,
      errors: 5,
      hints: 1,
      ...stale,
    }),
    at("e2e-h3-a1", H3, 40, {
      accuracy: 0.9,
      cpm: 150,
      activeMs: 30_000,
      errors: 2,
      hints: 0,
    }),
  ];
}

let index: ContentIndex | null = null;
/** The e2e server's content (real content plus the fixtures). */
export function scratchIndex(): ContentIndex {
  index ??= buildIndex(E2E_CONTENT_DIR);
  return index;
}

export function snippet(id: string) {
  const s = scratchIndex().snippets.find((x) => x.id === id);
  if (!s) throw new Error(`no snippet ${id} in ${E2E_CONTENT_DIR}`);
  return s;
}

/** Appends the fixture history (ids are fixed, so seeding twice is a no-op). */
export async function seedHistory(request: APIRequestContext): Promise<void> {
  for (const a of fixtureHistory(Date.now())) {
    const res = await request.post("/api/attempts", { data: a });
    expect(res.ok(), await res.text()).toBe(true);
  }
}

/** A fresh user.json (plus `patch`), so one spec's presets and marks never leak into the next. */
export async function resetUser(
  request: APIRequestContext,
  patch: Partial<UserState> = {},
): Promise<void> {
  const res = await request.put("/api/user", {
    data: { ...defaultUser(), ...patch },
  });
  expect(res.ok(), await res.text()).toBe(true);
}

/**
 * Question attempts left by earlier specs in the same run make concepts
 * "learning"; a test that needs a fresh question history starts from an
 * empty file (the server reads it on every request).
 */
export function clearQuestionHistory(): void {
  rmSync(path.join(E2E_DATA_DIR, "question-history.jsonl"), { force: true });
}

export function userOnDisk(): UserState {
  const file = path.join(E2E_DATA_DIR, "user.json");
  if (!existsSync(file)) return defaultUser();
  return JSON.parse(readFileSync(file, "utf8")) as UserState;
}

/** Opens the practice page with `query` and then the setup drawer. */
export async function openSetup(page: Page, query: string): Promise<Locator> {
  await page.goto(`/?${query}`);
  await expect(page.getByTestId("preset-bar")).toBeVisible();
  await expect(page.getByTestId("loading-history")).toHaveCount(0);
  await page.getByTestId("open-setup").click();
  const drawer = page.getByTestId("setup-drawer");
  await expect(drawer).toBeVisible();
  return drawer;
}

/** Snippet ids in the drawer's session preview, in session order. */
export async function previewIds(page: Page): Promise<string[]> {
  return page
    .locator("[data-preview]")
    .evaluateAll((els) => els.map((e) => e.getAttribute("data-preview")!));
}

export function query(page: Page): URLSearchParams {
  return new URL(page.url()).searchParams;
}

/** YYYY-MM-DD (UTC) of `daysAgo` days before now, for the date inputs. */
export function dayString(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * DAY).toISOString().slice(0, 10);
}

/** Waits for a typing session and focuses its editor. */
export async function waitForEditor(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const h = (window as unknown as { __mmt?: { session: unknown } }).__mmt;
    return Boolean(h?.session);
  });
  await page.locator(".mmt-overlay .monaco-editor").click();
}

export async function sessionCount(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      (window as unknown as { __mmt: { sessionCount: number } }).__mmt
        .sessionCount,
  );
}
