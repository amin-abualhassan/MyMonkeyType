import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { DRILL_FILES } from "../../../tests/fixtures/drills.ts";
import { MALFORMED } from "../../../tests/fixtures/malformed.ts";
import { loadVocab } from "./indexer.ts";
import { hashSnippet, measure, parseSnippetFile } from "./parser.ts";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const contentDir = path.join(repoRoot, "content");
const vocab = loadVocab(contentDir);
const read = (rel: string) => readFileSync(path.join(contentDir, rel), "utf8");

function parseOk(text: string, file = "algorithms/x.py") {
  const res = parseSnippetFile(text, file, vocab);
  expect(res.errors).toEqual([]);
  return res.units;
}

const header = (...extra: string[]) =>
  [
    "# ---",
    "# id: algo.x",
    "# title: X",
    "# kind: algorithm",
    "# topics: [graph]",
    "# difficulty: easy",
    ...extra,
    "# ---",
  ].join("\n");
const tests = "\n\n# @tests\ndef test_x():\n    assert True\n";

describe("parseSnippetFile: sample files", () => {
  it("parses a single-snippet file (dijkstra)", () => {
    const [u] = parseOk(read("algorithms/graph/dijkstra.py"), "algorithms/graph/dijkstra.py");
    expect(u!.id).toBe("algo.graph.dijkstra");
    expect(u!.category).toBe("algorithms");
    expect(u!.path).toBe("algorithms/graph");
    expect(u!.complexity).toEqual({ time: "O((V + E) log V)", space: "O(V + E)" });
    expect(u!.prompt).toBe(
      "Given n nodes 0..n-1 and weighted directed edges (u, v, w), return the shortest distance from src to every node (inf if unreachable).",
    );
    // free text keeps colons that YAML would reject
    expect(u!.notes).toBe("Skip stale heap entries with `if d > dist[u]: continue`.");
    const lines = u!.target.split("\n");
    expect(lines[0]).toBe(
      "def dijkstra(n: int, edges: list[tuple[int, int, int]], src: int) -> list[float]:",
    );
    expect(lines.at(-1)).toBe("    return dist");
    expect(u!.typedLines).toBe(lines.length);
    expect(u!.hasPrefill).toBe(false);
    expect(u!.prefill).toBe("");
    expect(u!.startLine).toBe(20);
  });

  it("parses a prefill (trapping rain water) and keeps body indentation", () => {
    const [u] = parseOk(read("problems/trapping_rain_water.py"), "problems/trapping_rain_water.py");
    expect(u!.prefill).toBe("class Solution:\n    def trap(self, height: List[int]) -> int:");
    expect(u!.target.startsWith("        l, r = 0, len(height) - 1\n")).toBe(true);
    expect(u!.target.endsWith("        return res")).toBe(true);
    expect(u!.hasPrefill).toBe(true);
    expect(u!.leetcode).toEqual({ id: 42, slug: "trapping-rain-water" });
  });

  it("splits a multi-item file into units with overrides", () => {
    const units = parseOk(read("python/heapq_basics.py"), "python/heapq_basics.py");
    expect(units.map((u) => u.id)).toEqual(["py.heapq.push-pop", "py.heapq.max-heap", "py.heapq.tiebreak"]);
    const [pushPop, maxHeap, tiebreak] = units;
    expect(pushPop!.target).toBe("h = []\nheapq.heappush(h, 3)\nheapq.heappush(h, 1)\nsmallest = heapq.heappop(h)");
    expect(pushPop!.title).toBe("Push and pop");
    expect(maxHeap!.tags).toEqual(["gotcha"]);
    expect(pushPop!.tags).toEqual([]);
    expect(tiebreak!.difficulty).toBe("medium");
    expect(pushPop!.difficulty).toBe("easy");
    expect(units.every((u) => u.notes?.startsWith("heapq is a min-heap"))).toBe(true);
    expect(units.every((u) => u.fileId === "py.heapq")).toBe(true);
  });
});

describe("parseSnippetFile: rules", () => {
  it("types everything between header and tests when there are no markers", () => {
    const [u] = parseOk(`${header()}\n\n\nx = 1\ny = 2\n${tests}`);
    expect(u!.target).toBe("x = 1\ny = 2");
  });

  it("folds multi-line text values and accepts JSON-quoted text", () => {
    const [u] = parseOk(
      `${header('# notes: first line', '#   second: line', '# prompt: "quoted: \\"yes\\""')}\nx = 1${tests}`,
    );
    expect(u!.notes).toBe("first line second: line");
    expect(u!.prompt).toBe('quoted: "yes"');
  });

  it("accepts indented markers and dedents a region without prefill", () => {
    const text = `${header()}\nclass A:\n    # @type-start\n    def f(self):\n        return 1\n    # @type-end\n${tests}`;
    const [u] = parseOk(text);
    expect(u!.target).toBe("def f(self):\n    return 1");
  });

  it("normalises CRLF, tabs and trailing whitespace", () => {
    const lf = `${header()}\n# @type-start\nif x:\n    y = 1\n# @type-end${tests}`;
    const crlf = lf.replaceAll("\n", "\r\n").replace("    y = 1", "\ty = 1   ");
    const [a] = parseOk(lf);
    const [b] = parseOk(crlf);
    expect(b!.target).toBe(a!.target);
    expect(b!.hash).toBe(a!.hash);
  });

  it("derives counts and the hash", () => {
    expect(measure("def f():\n    return 1")).toEqual({ typedLines: 2, chars: 21, effectiveChars: 17 });
    expect(measure("é")).toEqual({ typedLines: 1, chars: 1, effectiveChars: 1 });
    const expected = createHash("sha256").update("pre\u0000body").digest("hex");
    expect(hashSnippet("pre", "body")).toBe(expected);
  });

  it("changes the hash when the prefill changes", () => {
    expect(hashSnippet("a", "b")).not.toBe(hashSnippet("", "b"));
  });
});

describe("parseSnippetFile: malformed files", () => {
  it.each(MALFORMED)("$name", ({ text, file, line, message }) => {
    const res = parseSnippetFile(text, file, vocab);
    expect(res.units).toEqual([]);
    expect(res.errors.length).toBeGreaterThan(0);
    expect(res.errors.map((e) => e.line)).toContain(line);
    expect(res.errors.map((e) => e.message).join(" | ")).toContain(message);
  });
});

describe("parseSnippetFile: drills (Phase 2.5)", () => {
  const [rel, text] = Object.entries(DRILL_FILES)[0]!;
  const units = parseOk(text, rel);
  const byItem = new Map(units.map((u) => [u.itemId, u]));

  it("makes one recall-first unit per item with its drill fields", () => {
    expect(units.map((u) => u.id)).toEqual([
      "drill.sample.reverse",
      "drill.sample.floor",
      "drill.sample.countdown",
      "drill.sample.grid",
      "drill.sample.squares",
    ]);
    for (const u of units) {
      expect(u.kind).toBe("drill");
      expect(u.recall).toBe(true);
    }
    expect(units.map((u) => u.drillType)).toEqual([
      "write",
      "predict",
      "write",
      "fix",
      "translate",
    ]);
  });

  it("shows the setup locked (the prefill), types the answer, keeps alternatives", () => {
    const r = byItem.get("reverse")!;
    expect(r.prefill).toBe('s = "Hello, World"');
    expect(r.hasPrefill).toBe(true);
    expect(r.target).toBe("s[::-1]");
    expect(r.alternatives).toEqual(['"".join(reversed(s))']);
    expect(r.expect).toBe("'dlroW ,olleH'");
    expect(r.tags).toEqual(["seed"]);
    expect(r.hash).toBe(hashSnippet(r.prefill, r.target));
    const sq = byItem.get("squares")!;
    expect(sq.prefill).toBe("nums = [1, 2, 3]");
    expect(sq.check).toBe("res == [1, 4, 9]");
    expect(byItem.get("countdown")!.expectStdout).toBe("2\n1\n0\n");
    expect(byItem.get("countdown")!.target).toBe(
      "for i in range(2, -1, -1):\n    print(i)",
    );
  });

  it("keeps a prompt's fenced code block line by line", () => {
    expect(byItem.get("floor")!.prompt).toBe(
      "What does this evaluate to?\n```python\n-7 // 2\n```",
    );
  });

  it("gives non-drill units empty drill fields", () => {
    const [u] = parseOk(`${header()}\nx = 1${tests}`);
    expect(u!.drillType).toBeNull();
    expect(u!.recall).toBe(false);
    expect(u!.alternatives).toEqual([]);
    expect([u!.expect, u!.expectStdout, u!.check]).toEqual([null, null, null]);
  });
});
