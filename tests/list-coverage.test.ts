/**
 * P2-7 problem lists: every problem's `sources` names exactly the lists it
 * is on (matched by LeetCode slug), and the library covers NeetCode 150,
 * Blind 75 and Grind 75 in full. Also the coverage numbers themselves.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { buildIndex } from "../app/src/content/indexer.ts";
import type { IndexedSnippet, ProblemList } from "../app/src/content/types.ts";
import { listCoverage } from "../app/src/practice/coverage.ts";
import type { SnippetStats } from "../app/src/practice/stats.ts";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const index = buildIndex(path.join(repoRoot, "content"));

describe("problem lists", () => {
  it("are the three lists, read without problems", () => {
    expect(index.lists.map((l) => l.name).sort()).toEqual([
      "blind-75",
      "grind-75",
      "neetcode-150",
    ]);
    expect(index.problems.filter((p) => p.file.startsWith("_lists"))).toEqual(
      [],
    );
    const sizes = Object.fromEntries(
      index.lists.map((l) => [l.name, l.problems.length]),
    );
    expect(sizes).toEqual({
      "neetcode-150": 150,
      "blind-75": 75,
      "grind-75": 75,
    });
  });

  it("every problem's sources name exactly the lists it is on", () => {
    const wrong: string[] = [];
    for (const s of index.snippets) {
      if (!s.leetcode) continue;
      const on = index.lists
        .filter((l) => l.problems.some((p) => p.slug === s.leetcode!.slug))
        .map((l) => l.name)
        .sort();
      const named = s.sources
        .filter((x) => index.lists.some((l) => l.name === x))
        .sort();
      if (on.join() !== named.join())
        wrong.push(`${s.id}: sources [${named}] but on [${on}]`);
    }
    expect(wrong).toEqual([]);
  });

  it("the library covers every problem on every list", () => {
    const cov = listCoverage(index.lists, index.snippets, new Map());
    for (const c of cov) {
      expect(c.missing, c.name).toEqual([]);
      expect(c.inLibrary).toBe(c.total);
    }
  });
});

describe("list coverage", () => {
  const list: ProblemList = {
    name: "mini",
    title: "Mini",
    source: "x",
    retrieved: "2026-11-27",
    problems: [
      { id: 1, slug: "a", name: "A" },
      { id: 2, slug: "b", name: "B" },
      { id: 3, slug: "c", name: "C" },
      { id: 4, slug: "d", name: "D" },
    ],
  };
  const unit = (id: string, slug: string) =>
    ({ id, leetcode: { id: 0, slug } }) as unknown as IndexedSnippet;
  const st = (mastered: number) => ({ mastered }) as unknown as SnippetStats;

  it("counts in the library, practised and mastered (fade 2) by slug", () => {
    const snippets = [
      unit("lc.a", "a"),
      unit("lc.b#1", "b"),
      unit("lc.b#2", "b"),
      unit("lc.c", "c"),
    ];
    const stats = new Map([
      ["lc.a", st(3)],
      ["lc.b#2", st(1)],
    ]);
    expect(listCoverage([list], snippets, stats)).toEqual([
      {
        name: "mini",
        title: "Mini",
        total: 4,
        inLibrary: 3,
        practised: 2,
        mastered: 1,
        missing: ["d"],
      },
    ]);
  });
});
