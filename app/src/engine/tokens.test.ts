import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { buildIndex, loadApi } from "../content/indexer.ts";
import {
  blocksMask,
  fadeMask,
  findBlocks,
  firstLettersMask,
  hiddenShare,
  identifiersMask,
  linesMask,
  RECALL_SHARE,
} from "./fade-styles.ts";
import { fadeHiddenLines } from "./fade.ts";
import { ghostMask, layoutRuns, maskKey } from "./ghost.ts";
import { classifyTokens, lexPython, structuralSpans } from "./tokens.ts";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const contentDir = path.join(repoRoot, "content");
const api = loadApi(contentDir);
const { snippets } = buildIndex(contentDir);

const CODE = [
  "def top(nums: list[int], k: int) -> list[int]:",
  "    heap = []",
  "    for i, x in enumerate(nums):",
  "        if x > 0 and i != k:",
  "            heapq.heappush(heap, (-x, i))",
  "    q = deque(nums)",
  "    q.popleft()",
  "    nums.sort(key=lambda x: (-x[1], x[0]))",
  '    s = "a#b"  # note',
  "    return [heapq.heappop(heap)[1] for _ in range(k)]",
].join("\n");

const cls = (text: string) =>
  // the first occurrence (a parameter is classed where it is declared)
  classifyTokens(CODE, { api }).find((t) => t.text === text)?.cls;

describe("classifyTokens (P2-1.2)", () => {
  it("semantic classes", () => {
    expect(cls("def")).toBe("keyword");
    expect(cls("for")).toBe("keyword");
    expect(cls("enumerate")).toBe("builtin-call");
    expect(cls("heappush")).toBe("stdlib-call");
    expect(cls("deque")).toBe("stdlib-call");
    expect(cls("popleft")).toBe("method-call");
    expect(cls("sort")).toBe("method-call");
    expect(cls("nums")).toBe("parameter");
    expect(cls("heap")).toBe("identifier");
    expect(cls("0")).toBe("number");
    expect(cls('"a#b"')).toBe("string");
    expect(cls("# note")).toBe("comment");
    expect(cls(">")).toBe("comparison");
    expect(cls("!=")).toBe("comparison");
    expect(cls("=")).toBe("operator");
    expect(cls("(")).toBe("bracket");
    expect(cls(",")).toBe("punctuation");
    expect(cls("->")).toBe("punctuation");
  });

  it("API calls come from content/_api.yaml", () => {
    const toks = classifyTokens(CODE, { api });
    const apiNames = toks.filter((t) => t.api).map((t) => t.text);
    expect(apiNames).toEqual(
      expect.arrayContaining([
        "heappush",
        "deque",
        "popleft",
        "sort",
        "heappop",
      ]),
    );
    // a user-defined method is a method call, not API
    const mine = classifyTokens("self.dfs(x)", { api }).find(
      (t) => t.text === "dfs",
    );
    expect(mine?.cls).toBe("method-call");
    expect(mine?.api).toBe(false);
  });

  it("structural spans: conditions, returns, key= arguments, lambda bodies", () => {
    const toks = classifyTokens(CODE, { api });
    const spans = structuralSpans(CODE, toks).map((s) => [
      s.kind,
      CODE.slice(s.start, s.end),
    ]);
    expect(spans).toContainEqual(["condition", "x > 0 and i != k"]);
    expect(spans).toContainEqual([
      "return-expr",
      "[heapq.heappop(heap)[1] for _ in range(k)]",
    ]);
    expect(spans).toContainEqual([
      "key-argument",
      "key=lambda x: (-x[1], x[0])",
    ]);
    expect(spans).toContainEqual(["lambda-body", "(-x[1], x[0])"]);
    const inCond = toks.find((t) => t.text === "and");
    expect(inCond?.context).toContain("condition");
  });

  it("a conditional expression is not a statement condition", () => {
    const t = "y = a if b else c";
    const spans = structuralSpans(t, classifyTokens(t));
    expect(spans.filter((s) => s.kind === "condition")).toEqual([]);
  });

  it("Monaco token types are taken from the editor when given", () => {
    const toks = classifyTokens("x = 1", {
      monacoTypes: () => [
        { offset: 0, type: "identifier.python" },
        { offset: 4, type: "number.python" },
      ],
    });
    expect(toks.map((t) => t.monacoType)).toEqual([
      "identifier.python",
      "identifier.python",
      "number.python",
    ]);
  });

  it("tokens never overlap and cover every non-space character of every snippet", () => {
    for (const s of snippets) {
      const toks = lexPython(s.target);
      let at = 0;
      for (const t of toks) {
        expect(t.start, s.id).toBeGreaterThanOrEqual(at);
        expect(/^[\s\\]*$/.test(s.target.slice(at, t.start)), s.id).toBe(true);
        at = t.end;
      }
      expect(/^\s*$/.test(s.target.slice(at)), s.id).toBe(true);
    }
  });
});

describe("fade styles (P2-1.3)", () => {
  const T =
    "def f(xs):\n    total = 0\n    for x in xs:\n        total += x\n    return total";

  it("lines = Phase 1's levels", () => {
    for (const level of [0, 1, 2, 3] as const) {
      const mask = linesMask(T, level, 5);
      const hidden = fadeHiddenLines(T, level, 5);
      mask.forEach((r, i) => expect(r.length > 0).toBe(hidden[i]));
    }
  });

  it("identifiers hides names only", () => {
    const m = identifiersMask(T);
    const shown = T.split("\n").map((l, i) => {
      const chars = [...l];
      for (const [a, b] of m[i]!) for (let c = a; c < b; c++) chars[c] = "_";
      return chars.join("");
    });
    expect(shown).toEqual([
      "def _(__):",
      "    _____ = 0",
      "    for _ in __:",
      "        _____ += _",
      "    return _____",
    ]);
  });

  it("first letters keeps the first character of names, keywords and literals", () => {
    const m = firstLettersMask("return total + 10");
    const chars = [..."return total + 10"];
    for (const [a, b] of m[0]!) for (let c = a; c < b; c++) chars[c] = "_";
    expect(chars.join("")).toBe("r_____ t____ + 1_");
  });

  it("blocks: function bodies and top-level loops, rotating", () => {
    expect(findBlocks(T)).toEqual([
      { header: 0, first: 1, last: 4 },
      { header: 2, first: 3, last: 3 },
    ]);
    const a = blocksMask(T, 0).map((r) => r.length > 0);
    const b = blocksMask(T, 1).map((r) => r.length > 0);
    expect(a).toEqual([false, true, true, true, true]);
    expect(b).toEqual([false, false, false, true, false]);
    expect(blocksMask(T, 2)).toEqual(blocksMask(T, 0));
    // nothing to rotate through: the whole snippet is the block
    expect(blocksMask("x = 1", 3)).toEqual([[[0, 5]]]);
  });

  it("hidden share (the 30% recall rule)", () => {
    expect(hiddenShare(T, linesMask(T, 0, 1))).toBe(0);
    expect(hiddenShare(T, linesMask(T, 3, 1))).toBe(1);
    const ids = hiddenShare(T, identifiersMask(T));
    expect(ids).toBeGreaterThan(RECALL_SHARE);
    expect(ids).toBeLessThan(1);
  });

  it("every style masks every snippet within its lines", () => {
    for (const s of snippets) {
      const lines = s.target.split("\n");
      for (const style of [
        "lines",
        "identifiers",
        "first-letters",
        "blocks",
      ] as const) {
        const m = fadeMask(s.target, style, {
          level: 2,
          seed: 3,
          blockIndex: 1,
          api,
        });
        expect(m.length, `${s.id} ${style}`).toBe(lines.length);
        m.forEach((ranges, i) => {
          for (const [a, b] of ranges) {
            expect(a).toBeGreaterThanOrEqual(0);
            expect(b).toBeLessThanOrEqual(lines[i]!.length);
            expect(b).toBeGreaterThan(a);
          }
        });
      }
    }
  });
});

describe("ghost runs over a layout", () => {
  it("with a prefill they match Phase 1's mask", () => {
    const prefill = "def f(xs):";
    const target = "    total = 0\n    for x in xs:\n        total += x";
    const textLines = `${prefill}\n${target}`.split("\n");
    const targetLines = target.split("\n");
    const doc = "    total = 0\n    fo";
    const cursor = { line: 1, col: 6 };
    const fadeHidden = fadeHiddenLines(target, 2, 1);
    const phase1 = ghostMask({
      docLines: doc.split("\n"),
      cursor,
      targetLines,
      fadeHidden,
      revealed: [{ start: 20, end: 21 }],
      showShape: false,
    });
    const runs = layoutRuns({
      textLines,
      gaps: [{ start: prefill.length + 1, end: textLines.join("\n").length }],
      typedCols: [prefill.length, ...phase1.map((m) => m.typedCols)],
      hidden: [[], ...linesMask(target, 2, 1)],
      revealed: [
        { start: prefill.length + 1 + 20, end: prefill.length + 1 + 21 },
      ],
      showShape: false,
      blanks: false,
    });
    // the prefill line: all drawn by the editor above
    expect(runs[0]!.runs).toEqual([
      { from: 0, to: prefill.length, cls: "typed" },
    ]);
    phase1.forEach((m, i) => {
      const r = runs[i + 1]!.runs;
      const typed = r.find((x) => x.cls === "typed");
      expect(typed?.to ?? 0, `line ${i}`).toBe(m.typedCols);
      expect(r.some((x) => x.cls === "hidden")).toBe(
        m.faded && m.typedCols < targetLines[i]!.length,
      );
      expect(r.some((x) => x.cls === "revealed")).toBe(
        m.revealed.some(([, e]) => e > m.typedCols),
      );
      void maskKey(m);
    });
  });

  it("cloze blanks never show their answer in the ghost", () => {
    const runs = layoutRuns({
      textLines: ["x = alpha + beta"],
      gaps: [{ start: 4, end: 9 }],
      typedCols: [4],
      hidden: [[]],
      revealed: [{ start: 4, end: 9 }],
      showShape: false,
      blanks: true,
    });
    expect(runs[0]!.runs).toEqual([
      { from: 0, to: 4, cls: "typed" },
      { from: 4, to: 9, cls: "hidden" },
      { from: 9, to: 16, cls: "typed" },
    ]);
  });
});
