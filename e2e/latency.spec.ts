/**
 * Performance budget (§10): app logic per keystroke p95 < 8 ms on a
 * 150-line snippet (evaluate + ghost + decorations, timed in the session),
 * and the first editor ready < 2 s after navigation.
 */
import path from "node:path";
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { loadVocab } from "../app/src/content/indexer.ts";
import { parseSnippetFile } from "../app/src/content/parser.ts";
import type { IndexedSnippet } from "../app/src/content/types.ts";
import { openSnippet, plan, typeSnippet } from "./typing.ts";

const FIXTURE = "e2e/fixtures/content/algorithms/e2e_long150.py";

function fixture(): IndexedSnippet {
  const vocab = loadVocab(path.resolve("content"));
  const res = parseSnippetFile(
    readFileSync(FIXTURE, "utf8"),
    "algorithms/e2e_long150.py",
    vocab,
  );
  expect(res.errors).toEqual([]);
  return { ...res.units[0]!, order: 0, mtime: 0, absPath: FIXTURE };
}

test("per-keystroke p95 under 8 ms on 150 lines; editor ready under 2 s", async ({
  page,
}) => {
  test.setTimeout(600_000);
  const s = fixture();
  expect(s.typedLines).toBeGreaterThanOrEqual(145);

  // warm the dev server's module cache, then measure a fresh load
  await openSnippet(page, { id: s.id, preset: "leetcode" });
  await openSnippet(page, { id: s.id, preset: "leetcode" });
  const readyMs = await page.evaluate(
    () => (window as unknown as { __mmt: { readyMs: number } }).__mmt.readyMs,
  );

  const info = await typeSnippet(page, plan(s, "leetcode"), {
    stuckMs: 10_000,
  });
  expect(info.complete).toBe(true);
  expect(info.errors).toBe(0);

  const samples = await page.evaluate(
    () =>
      (window as unknown as { __mmt: { session: { latency: number[] } } }).__mmt
        .session.latency,
  );
  const sorted = [...samples].sort((a, b) => a - b);
  const p = (q: number) =>
    sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]!;
  console.log(
    `editor ready ${readyMs.toFixed(0)} ms; ${samples.length} changes: p50 ${p(0.5).toFixed(2)} ms, p95 ${p(0.95).toFixed(2)} ms, max ${sorted.at(-1)!.toFixed(2)} ms`,
  );
  expect(samples.length).toBeGreaterThan(3000);
  expect(p(0.95)).toBeLessThan(8);
  expect(readyMs).toBeLessThan(2000);
});
