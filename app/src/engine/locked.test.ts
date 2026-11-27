import path from "node:path";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildIndex } from "../content/indexer.ts";
import { DEFAULT_PROFILE, evaluate, type EngineProfile } from "./evaluate.ts";
import { prng } from "./fade.ts";
import {
  evaluateGap,
  evaluateLayout,
  gapAt,
  gapContext,
  gapInitial,
  initialDoc,
  linesLayout,
  lockedParts,
  mapRanges,
  prefillLayout,
  rangesLayout,
  recordedPos,
  type DocRange,
  type LockedLayout,
} from "./locked.ts";
import { classifyTokens, lexPython } from "./tokens.ts";

// the three built-in editor presets' engine profiles (editor/behavior.ts)
const PROFILES: Record<string, EngineProfile> = {
  leetcode: DEFAULT_PROFILE,
  vscode: DEFAULT_PROFILE,
  plain: { closers: "", autoDedent: false, tabSize: 4 },
};

describe("layouts", () => {
  it("the prefill is one locked range before one gap (Phase 1)", () => {
    const l = prefillLayout("def f():", "    return 1", true);
    expect(l.text).toBe("def f():\n    return 1");
    expect(l.gaps).toEqual([{ start: 9, end: 21 }]);
    expect(l.originLine).toBe(1);
    expect(lockedParts(l)).toEqual(["def f():\n", ""]);
    // the first line's indentation is pre-typed, like Phase 1's prefill
    expect(gapInitial(l, 0)).toBe("    ");
    expect(initialDoc(l)).toEqual({
      doc: "def f():\n    ",
      ranges: [{ start: 9, end: 13 }],
    });
  });

  it("prefill off: everything is one gap", () => {
    const l = prefillLayout("def f():", "    return 1", false);
    expect(l.gaps).toEqual([{ start: 0, end: l.text.length }]);
    expect(l.originLine).toBe(0);
    expect(initialDoc(l).doc).toBe("");
  });

  it("ranges are merged when they touch and trimmed of blank edges", () => {
    const l = rangesLayout("", "ab cd\n\nef", [
      { start: 0, end: 1 },
      { start: 1, end: 2 },
      { start: 2, end: 6 },
      { start: 7, end: 9 },
    ]);
    // " cd" loses its leading space (mid-line), so it no longer touches "ab"
    expect(l.gaps).toEqual([
      { start: 0, end: 2 },
      { start: 3, end: 5 },
      { start: 7, end: 9 },
    ]);
  });

  it("a chunk never starts or ends on a blank line", () => {
    const t = "a = 1\n\nb = 2\n\nc = 3";
    const l = linesLayout("", t, 1, 3);
    expect(l.text.slice(l.gaps[0]!.start, l.gaps[0]!.end)).toBe("b = 2");
  });

  it("a chunk of blank lines only takes in the next line with code (else the one before)", () => {
    const t = "def f():\n    return 1\n\n\ndef g():\n    return 2";
    const gap = (l: ReturnType<typeof linesLayout>) =>
      l.gaps.map((g) => l.text.slice(g.start, g.end));
    expect(gap(linesLayout("", t, 2, 3))).toEqual(["def g():"]);
    expect(gap(linesLayout("", "a = 1\n\n", 1, 2))).toEqual(["a = 1"]);
  });

  it("chunk positions are recorded against the snippet's typed region", () => {
    const l = linesLayout("def f():", "    a = 1\n    b = 2\n    c = 3", 1, 1);
    expect(l.text.slice(l.gaps[0]!.start, l.gaps[0]!.end)).toBe("    b = 2");
    expect(recordedPos(l, l.gaps[0]!.start)).toEqual({ line: 1, col: 0 });
  });
});

describe("mapping edits", () => {
  const ranges: DocRange[] = [
    { start: 4, end: 4 },
    { start: 8, end: 8 },
  ];
  it("inserting at either edge of a gap belongs to it", () => {
    expect(mapRanges(ranges, [{ offset: 4, length: 0, text: "foo" }])).toEqual({
      ranges: [
        { start: 4, end: 7 },
        { start: 11, end: 11 },
      ],
      edited: [0],
    });
  });
  it("an edit touching locked text is refused", () => {
    expect(mapRanges(ranges, [{ offset: 3, length: 1, text: "" }])).toBe(null);
    expect(mapRanges(ranges, [{ offset: 5, length: 0, text: "x" }])).toBe(null);
    expect(mapRanges(ranges, [{ offset: 0, length: 9, text: "x" }])).toBe(null);
  });
  it("several edits of one event map from the end backwards", () => {
    const r = mapRanges(
      [
        { start: 0, end: 2 },
        { start: 5, end: 7 },
      ],
      [
        { offset: 0, length: 1, text: "xyz" },
        { offset: 6, length: 1, text: "" },
      ],
    );
    expect(r).toEqual({
      ranges: [
        { start: 0, end: 4 },
        { start: 7, end: 8 },
      ],
      edited: [0, 1],
    });
  });
  it("gapAt includes both edges", () => {
    expect(gapAt(ranges, 4)).toBe(0);
    expect(gapAt(ranges, 8)).toBe(1);
    expect(gapAt(ranges, 6)).toBe(-1);
  });
});

describe("checking a gap", () => {
  const mid = {
    lineStart: false,
    startCol: 7,
    followedByLocked: true,
    endsMidLine: true,
  };
  it("a mid-line gap: spaces are never pending indentation", () => {
    expect(evaluateGap(" ", { line: 0, col: 1 }, "lo <= hi", mid).status).toBe(
      "off-track",
    );
    expect(
      evaluateGap("lo", { line: 0, col: 2 }, "lo <= hi", mid),
    ).toMatchObject({
      status: "on-track",
      progressIndex: 2,
    });
  });
  it("error columns are document columns", () => {
    const ev = evaluateGap("lx", { line: 0, col: 2 }, "lo <= hi", mid);
    expect(ev.status).toBe("off-track");
    expect(ev.errors[0]!.startCol).toBeGreaterThanOrEqual(7);
  });
  it("a trailing space before locked text is wrong", () => {
    expect(
      evaluateGap("lo <= hi ", { line: 0, col: 9 }, "lo <= hi", mid).status,
    ).toBe("off-track");
    expect(
      evaluateGap("lo <= hi", { line: 0, col: 8 }, "lo <= hi", mid).status,
    ).toBe("complete");
  });
  it("an extra line before locked lines is wrong; at the end of the text it is fine", () => {
    const chunk = {
      lineStart: true,
      startCol: 0,
      followedByLocked: true,
      endsMidLine: false,
    };
    const t = "    a = 1\n    b = 2";
    expect(
      evaluateGap(`${t}\n    `, { line: 2, col: 4 }, t, chunk).status,
    ).toBe("off-track");
    expect(
      evaluateGap(`${t}\n    `, { line: 2, col: 4 }, t, {
        ...chunk,
        followedByLocked: false,
      }).status,
    ).toBe("complete");
  });
  it("a gap at a line start behaves exactly like Phase 1's evaluate", () => {
    const ctx = {
      lineStart: true,
      startCol: 0,
      followedByLocked: false,
      endsMidLine: false,
    };
    const t = "    if x:\n        y()";
    for (let k = 0; k <= t.length; k++) {
      const doc = t.slice(0, k);
      const lines = doc.split("\n");
      const cur = {
        line: lines.length - 1,
        col: lines[lines.length - 1]!.length,
      };
      expect(evaluateGap(doc, cur, t, ctx)).toEqual(evaluate(doc, cur, t));
    }
  });
});

// ---- properties: random snippets x random gap layouts x the 3 presets ------

/** Types `text` into the gap at `range`, keystroke by keystroke, with auto-closed brackets when the profile has them. */
function typeGap(
  layout: LockedLayout,
  k: number,
  profile: EngineProfile,
  wrongAt: number | null,
): void {
  const { doc: start, ranges: r0 } = initialDoc(layout);
  let doc = start;
  let ranges = r0;
  const g = layout.gaps[k]!;
  const target = layout.text.slice(g.start, g.end);
  const init = doc.slice(ranges[k]!.start, ranges[k]!.end);
  let caret = ranges[k]!.end;
  const pending: string[] = [];
  const pairs: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
  // as the session does (DECISIONS #188): no auto-closed bracket inside a
  // string literal unless the target wants that closer next
  const strings = lexPython(target).filter((t) => t.kind === "string");
  const inString = (i: number) =>
    strings.some((t) => t.start < i && i < t.end - 1);
  for (let i = init.length; i < target.length; i++) {
    const ch = wrongAt === i ? "~" : target[i]!;
    if (pending[0] === ch) {
      // type over the auto-inserted closer: the caret steps over it
      pending.shift();
      caret++;
      const ev = evaluateLayout(layout, doc, ranges, caret, profile);
      expect(ev.gaps[k]!.evaluation.status).not.toBe("off-track");
      continue;
    }
    const closer =
      ch in pairs &&
      profile.closers.includes(pairs[ch]!) &&
      !(inString(i) && target[i + 1] !== pairs[ch])
        ? pairs[ch]!
        : "";
    const change = { offset: caret, length: 0, text: ch + closer };
    const mapped = mapRanges(ranges, [change]);
    expect(mapped).not.toBe(null);
    doc = doc.slice(0, caret) + change.text + doc.slice(caret);
    ranges = mapped!.ranges;
    caret += 1;
    if (closer) pending.unshift(closer);
    const ev = evaluateLayout(layout, doc, ranges, caret, profile);
    const st = ev.gaps[k]!;
    if (wrongAt === i) {
      expect(
        st.evaluation.status,
        `wrong char at ${i} of ${JSON.stringify(target)}`,
      ).toBe("off-track");
      return;
    }
    if (i === target.length - 1 && pending.length === 0)
      expect(st.complete, `complete: ${JSON.stringify(target)}`).toBe(true);
    else
      expect(
        st.evaluation.status,
        `prefix ${i} of ${JSON.stringify(target)}`,
      ).not.toBe("off-track");
  }
  // closers left to type over at the end
  while (pending.length > 0) {
    pending.shift();
    caret++;
  }
  const ev = evaluateLayout(layout, doc, ranges, caret, profile);
  expect(ev.gaps[k]!.complete).toBe(true);
  // the other gaps are untouched and not complete
  ev.gaps.forEach((s, j) => {
    if (j !== k) expect(s.complete).toBe(false);
  });
}

function tokenGaps(target: string, seed: number) {
  const rand = prng(seed);
  return classifyTokens(target)
    .filter((t) => t.cls !== "bracket" && t.cls !== "comment" && rand() < 0.3)
    .map((t) => ({ start: t.start, end: t.end }));
}

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const { snippets } = buildIndex(path.join(repoRoot, "content"));

describe("locked ranges: properties", () => {
  it("every gap of a random layout types to completion, in every preset", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...snippets),
        fc.integer({ min: 1, max: 1_000_000 }),
        fc.constantFrom(...Object.keys(PROFILES)),
        (s, seed, preset) => {
          const lines = s.target.split("\n").length;
          const rand = prng(seed);
          const layout =
            seed % 3 === 0
              ? linesLayout(
                  s.prefill,
                  s.target,
                  Math.floor(rand() * lines),
                  Math.floor(rand() * lines),
                )
              : rangesLayout(s.prefill, s.target, tokenGaps(s.target, seed));
          fc.pre(layout.gaps.length > 0);
          const k = Math.floor(rand() * layout.gaps.length);
          typeGap(layout, k, PROFILES[preset]!, null);
        },
      ),
      { numRuns: 400 },
    );
  });

  it("a single wrong character in a gap is off track", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...snippets),
        fc.integer({ min: 1, max: 1_000_000 }),
        fc.constantFrom(...Object.keys(PROFILES)),
        (s, seed, preset) => {
          const layout = rangesLayout(
            s.prefill,
            s.target,
            tokenGaps(s.target, seed),
          );
          fc.pre(layout.gaps.length > 0);
          const rand = prng(seed + 1);
          const k = Math.floor(rand() * layout.gaps.length);
          const g = layout.gaps[k]!;
          const len = g.end - g.start - gapInitial(layout, k).length;
          fc.pre(len > 0);
          const at = gapInitial(layout, k).length + Math.floor(rand() * len);
          fc.pre(layout.text[g.start + at] !== "~");
          typeGap(layout, k, PROFILES[preset]!, at);
        },
      ),
      { numRuns: 400 },
    );
  });

  it("gap contexts: a gap starts a line exactly when its locked text ends with a newline", () => {
    for (const s of snippets.slice(0, 40)) {
      const layout = rangesLayout(s.prefill, s.target, tokenGaps(s.target, 7));
      const { doc, ranges } = initialDoc(layout);
      layout.gaps.forEach((g, k) => {
        const ctx = gapContext(layout, k, doc, ranges);
        const before = layout.text[g.start - 1];
        expect(ctx.lineStart).toBe(g.start === 0 || before === "\n");
      });
    }
  });
});
