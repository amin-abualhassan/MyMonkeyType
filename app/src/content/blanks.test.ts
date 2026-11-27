import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { BLANKS_FILES } from "../../../tests/fixtures/blanks.ts";
import { loadVocab } from "./indexer.ts";
import {
  balanced,
  hashSnippet,
  parseSnippetFile,
  wholeOccurrences,
} from "./parser.ts";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const vocab = loadVocab(path.join(repoRoot, "content"));

describe("authored cloze blanks (P2-3)", () => {
  it("strips '# @blank' from the target and records the line", () => {
    const res = parseSnippetFile(
      BLANKS_FILES["algorithms/blanks_single.py"]!,
      "algorithms/blanks_single.py",
      vocab,
    );
    expect(res.errors).toEqual([]);
    const [u] = res.units;
    expect(u!.target).toBe(
      [
        "    for x in xs:",
        "        heapq.heappush(h, x)",
        "    xs.sort(key=lambda x: (-x[1], x[0]))",
        "    return h",
      ].join("\n"),
    );
    expect(u!.target).not.toContain("@blank");
    expect(u!.blankLines).toEqual([1, 3]);
    expect(u!.blanks).toEqual([
      "heapq.heappush",
      "key=lambda x: (-x[1], x[0])",
    ]);
    // the hash ignores the markers
    expect(u!.hash).toBe(hashSnippet(u!.prefill, u!.target));
  });

  it("items take their own list or the file's", () => {
    const res = parseSnippetFile(
      BLANKS_FILES["python/blanks_items.py"]!,
      "python/blanks_items.py",
      vocab,
    );
    expect(res.errors).toEqual([]);
    const [a, b] = res.units;
    expect(a!.blanks).toEqual(["heapq.heappop"]);
    expect(b!.blanks).toEqual(["sorted(xs)"]);
    expect(b!.blankLines).toEqual([1]);
    expect(b!.target).toBe("xs = [2, 1]\nys = sorted(xs)");
  });

  it("balanced() is quote-aware", () => {
    expect(balanced("f(x)[0]")).toBe(true);
    expect(balanced('s.split("(")')).toBe(true);
    expect(balanced("f(x")).toBe(false);
    expect(balanced("x)")).toBe(false);
    expect(balanced("'abc")).toBe(false);
    expect(balanced("(]")).toBe(false);
  });

  it("wholeOccurrences() never splits a word", () => {
    expect(wholeOccurrences("heappush(h); heappushpop(h)", "heappush")).toEqual(
      [0],
    );
    expect(wholeOccurrences("a == b", "==")).toEqual([2]);
    expect(wholeOccurrences("xx = 1", "x = ")).toEqual([]);
  });
});
