import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  autoTail,
  cursorAtEnd,
  snippet,
} from "../../../tests/support/python-gen.ts";
import { buildIndex, listSnippetFiles, loadVocab } from "../content/indexer.ts";
import { parseSnippetFile } from "../content/parser.ts";
import {
  adaptQuotes,
  evaluateAlternatives,
  gapQuoteSwaps,
  pickAlternative,
  quoteSwaps,
  type QuoteSwap,
} from "./alternatives.ts";
import { DEFAULT_PROFILE } from "./evaluate.ts";
import {
  combineGaps,
  evaluateGapIn,
  gapTarget,
  initialDoc,
  prefillLayout,
  type LockedLayout,
} from "./locked.ts";

const at = (doc: string) => cursorAtEnd(doc);

describe("quoteSwaps", () => {
  it("finds plain and prefixed literals without quotes inside", () => {
    const t = `x = "ab" + f"{y}" + 'c'`;
    const s = quoteSwaps(t);
    expect(s.map((q) => t.slice(q.open, q.close + 1))).toEqual([
      '"ab"',
      '"{y}"',
      "'c'",
    ]);
  });

  it("skips literals holding a quote, triple quotes and unclosed text", () => {
    expect(quoteSwaps(`a = "it's"`)).toEqual([]);
    expect(quoteSwaps(`a = 'say "hi"'`)).toEqual([]);
    expect(quoteSwaps(`a = """doc"""`)).toEqual([]);
    expect(quoteSwaps(`a = "\\""`)).toEqual([]);
    expect(quoteSwaps(`a = "open`)).toEqual([]);
  });

  it("allows empty strings and escapes other than quotes", () => {
    expect(quoteSwaps(`"".join(xs)`)).toHaveLength(1);
    expect(quoteSwaps(`s.split("\\n")`)).toHaveLength(1);
  });
});

describe("adaptQuotes", () => {
  const t = `print("a", "b")`;
  const s = quoteSwaps(t);

  it("takes the other quote where the document typed it at an opener", () => {
    expect(adaptQuotes(t, s, `print('a`)).toBe(`print('a', "b")`);
    expect(adaptQuotes(t, s, `print("a", 'b`)).toBe(`print("a", 'b')`);
    expect(adaptQuotes(t, s, `print('a', 'b')`)).toBe(`print('a', 'b')`);
  });

  it("leaves the target alone otherwise (same length always)", () => {
    expect(adaptQuotes(t, s, `print(`)).toBe(t);
    expect(adaptQuotes(t, s, `print(x`)).toBe(t);
    expect(adaptQuotes(t, [], `print('a`)).toBe(t);
  });

  it("follows a line typed one level too deep (else: before its dedent)", () => {
    const target = `if x:\n    y = 1\nelif z == "a":\n    pass`;
    const sw = quoteSwaps(target);
    const doc = `if x:\n    y = 1\n    elif z == 'a`;
    expect(adaptQuotes(target, sw, doc)).toContain(`elif z == 'a':`);
  });
});

describe("evaluateAlternatives", () => {
  const targets = ["s[::-1]", `"".join(reversed(s))`];

  it("a key is right when any alternative still accepts it", () => {
    const r = evaluateAlternatives(`""`, { line: 0, col: 2 }, targets);
    expect(r.possible).toEqual([false, true]);
    expect(r.active).toBe(1);
    expect(r.evaluations[1]!.status).toBe("on-track");
  });

  it("the first possible alternative is the one in use", () => {
    const r = evaluateAlternatives("", { line: 0, col: 0 }, targets);
    expect(r.active).toBe(0);
    expect(r.possible).toEqual([true, true]);
  });

  it("complete as soon as any alternative is", () => {
    const doc = `"".join(reversed(s))`;
    const r = evaluateAlternatives(doc, at(doc), targets);
    expect(r.active).toBe(1);
    expect(r.evaluations[1]!.status).toBe("complete");
  });

  it("none possible: the preferred one (else the furthest) stays in use", () => {
    const doc = `"".x`;
    const r = evaluateAlternatives(doc, at(doc), targets, DEFAULT_PROFILE, {
      prefer: 1,
    });
    expect(r.possible).toEqual([false, false]);
    expect(r.active).toBe(1);
    const far = evaluateAlternatives(doc, at(doc), targets);
    expect(far.active).toBe(1);
  });

  it("auto-closed characters after the cursor stay pending for the alternative", () => {
    // `""` typed as `'` with the editor's closer, then the swap makes it `''`
    const r = evaluateAlternatives(
      `''`,
      { line: 0, col: 1 },
      targets,
      DEFAULT_PROFILE,
      {
        swaps: targets.map(quoteSwaps),
      },
    );
    expect(r.active).toBe(1);
    expect(r.targets[1]).toBe(`''.join(reversed(s))`);
    expect(r.evaluations[1]!.pendingAutoClose).toBe("'");
  });

  it("either quote style: off by default, on with the swaps", () => {
    const t = [`d.get("k", 0)`];
    const doc = `d.get('k', 0)`;
    expect(evaluateAlternatives(doc, at(doc), t).evaluations[0]!.status).toBe(
      "off-track",
    );
    expect(
      evaluateAlternatives(doc, at(doc), t, DEFAULT_PROFILE, {
        swaps: t.map(quoteSwaps),
      }).evaluations[0]!.status,
    ).toBe("complete");
  });

  it("a quote of the other kind at a closer is still a mistake", () => {
    const t = [`x = "ab"`];
    const doc = `x = "ab'`;
    const r = evaluateAlternatives(doc, at(doc), t, DEFAULT_PROFILE, {
      swaps: t.map(quoteSwaps),
    });
    expect(r.evaluations[0]!.status).toBe("off-track");
  });
});

describe("alternatives on a locked layout (a drill's setup above its answer)", () => {
  const setup = 's = "Hello, World"';
  const alts = ["s[::-1]", `"".join(reversed(s))`];
  const layouts = alts.map((a) => prefillLayout(setup, a, true));

  /** The alternative a document fits, the way the session picks it. */
  function pick(typed: string) {
    const start = initialDoc(layouts[0]!);
    const doc = start.doc + typed;
    const ranges = [{ start: start.ranges[0]!.start, end: doc.length }];
    const results = layouts.map((l) => {
      const states = [evaluateGapIn(l, 0, doc, ranges, doc.length)];
      return combineGaps(l, states, 0);
    });
    const best = pickAlternative(results, 0);
    return { best, status: results[best]!.status };
  }

  it("every prefix of either alternative is on track, and each completes", () => {
    for (const [k, a] of alts.entries()) {
      for (let i = 0; i < a.length; i++)
        expect(pick(a.slice(0, i)).status, `${a}[:${i}]`).toBe("on-track");
      expect(pick(a)).toEqual({ best: k, status: "complete" });
    }
  });

  it("a key no alternative accepts is off track", () => {
    expect(pick("x").status).toBe("off-track");
    expect(pick(`"".x`).status).toBe("off-track");
  });
});

describe("pickAlternative (the session's rule)", () => {
  const r = (status: "complete" | "on-track" | "off-track", progress = 0) => ({
    status,
    progress,
  });

  it("the first complete answer, else the first on track", () => {
    expect(pickAlternative([r("on-track"), r("complete")], 0)).toBe(1);
    expect(
      pickAlternative([r("off-track"), r("on-track"), r("on-track")]),
    ).toBe(1);
  });

  it("none fits: the one in use stays, else the one that got furthest", () => {
    const off = [r("off-track", 3), r("off-track", 9), r("off-track", 5)];
    expect(pickAlternative(off, 2)).toBe(2);
    expect(pickAlternative(off)).toBe(1);
    expect(pickAlternative(off, 7)).toBe(1);
  });
});

describe("gapQuoteSwaps: literals are found in the whole text", () => {
  // review finding: a blank that starts and ends inside two strings lexed on
  // its own reads `", "` as one literal, and `x', 'y` then completed it
  const text = 'print("x", "y")';
  const layout = (start: number, end: number): LockedLayout => ({
    text,
    gaps: [{ start, end }],
    originLine: 0,
  });

  it("a gap splitting two literals has nothing to swap", () => {
    const l = layout(7, 13);
    expect(gapTarget(l, 0)).toBe('x", "y');
    expect(gapQuoteSwaps(l)).toEqual([[]]);
    const typed = "x', 'y";
    const target = adaptQuotes(gapTarget(l, 0), gapQuoteSwaps(l)[0]!, typed);
    const doc = `print("${typed}")`;
    const ranges = [{ start: 7, end: 13 }];
    const st = evaluateGapIn(l, 0, doc, ranges, 13, DEFAULT_PROFILE, target);
    expect(st.complete).toBe(false);
    expect(st.evaluation.status).toBe("off-track");
  });

  it("literals wholly inside a gap still swap, gap-relative", () => {
    const l = layout(6, 14);
    expect(gapQuoteSwaps(l)).toEqual([
      [
        { open: 0, close: 2 },
        { open: 5, close: 7 },
      ],
    ]);
    const typed = `'x', 'y'`;
    const target = adaptQuotes(gapTarget(l, 0), gapQuoteSwaps(l)[0]!, typed);
    expect(target).toBe(typed);
  });

  it("matches quoteSwaps for a whole-snippet gap", () => {
    const whole = prefillLayout('s = "a b"', `s.split(" ")`, true);
    const g = whole.gaps[0]!;
    expect(gapQuoteSwaps(whole)[0]).toEqual(
      quoteSwaps(whole.text.slice(g.start, g.end)),
    );
  });
});

// ---- properties -------------------------------------------------------------

/** All literals of `t` flipped where `mask` says so (both delimiters). */
function flip(
  t: string,
  swaps: readonly QuoteSwap[],
  mask: readonly boolean[],
) {
  const cs = [...t];
  swaps.forEach((s, i) => {
    if (!mask[i]) return;
    const q = cs[s.open] === '"' ? "'" : '"';
    cs[s.open] = q;
    cs[s.close] = q;
  });
  return cs.join("");
}

function checkAlternatives(
  targets: readonly string[],
  k: number,
  quotes: boolean,
) {
  const swaps = quotes ? targets.map(quoteSwaps) : undefined;
  const typed = targets[k]!;
  let completions = 0;
  for (let i = 0; i <= typed.length; i++) {
    const prefix = typed.slice(0, i);
    const r = evaluateAlternatives(
      prefix,
      at(prefix),
      targets,
      DEFAULT_PROFILE,
      {
        ...(swaps ? { swaps } : {}),
      },
    );
    const status = r.evaluations[r.active]!.status;
    if (i === typed.length) expect(status, "full text").toBe("complete");
    else expect(status, `prefix ${i} of alternative ${k}`).toBe("on-track");
    if (status === "complete") completions++;
    const tail = autoTail(prefix);
    if (i < typed.length && tail) {
      const w = evaluateAlternatives(
        prefix + tail,
        at(prefix),
        targets,
        DEFAULT_PROFILE,
        {
          ...(swaps ? { swaps } : {}),
        },
      );
      expect(w.possible[w.active], `prefix ${i} + ${tail}`).toBe(true);
    }
  }
  expect(completions).toBe(1);
}

describe("alternatives: properties", () => {
  const distinct = fc
    .array(snippet, { minLength: 2, maxLength: 4 })
    .filter((ts) =>
      ts.every((a, i) =>
        ts.every((b, j) => i === j || (!a.startsWith(b) && !b.startsWith(a))),
      ),
    );

  it(
    "every prefix of any alternative is on track; each completes exactly once",
    { timeout: 120_000 },
    () => {
      fc.assert(
        fc.property(
          distinct.chain((ts) =>
            fc.tuple(
              fc.constant(ts),
              fc.integer({ min: 0, max: ts.length - 1 }),
            ),
          ),
          ([ts, k]) => checkAlternatives(ts, k, false),
        ),
        { numRuns: 50 },
      );
    },
  );

  it(
    "a single wrong character fits no alternative",
    { timeout: 120_000 },
    () => {
      fc.assert(
        fc.property(
          distinct.chain((ts) =>
            fc.tuple(
              fc.constant(ts),
              fc.integer({ min: 0, max: ts.length - 1 }),
              fc.nat(),
            ),
          ),
          ([ts, k, n]) => {
            const t = ts[k]!;
            const i = n % (t.length + 1);
            const doc = `${t.slice(0, i)}~`;
            const r = evaluateAlternatives(doc, at(doc), ts);
            expect(r.possible.some(Boolean)).toBe(false);
          },
        ),
        { numRuns: 200 },
      );
    },
  );

  it(
    "either quote style: any mix of flipped literals types to completion",
    { timeout: 120_000 },
    () => {
      fc.assert(
        fc.property(
          snippet.chain((t) =>
            fc.tuple(
              fc.constant(t),
              fc.array(fc.boolean(), { minLength: 20, maxLength: 20 }),
            ),
          ),
          ([t, mask]) => {
            const swaps = quoteSwaps(t);
            const typed = flip(t, swaps, mask);
            for (let i = 0; i <= typed.length; i++) {
              const prefix = typed.slice(0, i);
              const r = evaluateAlternatives(
                prefix,
                at(prefix),
                [t],
                DEFAULT_PROFILE,
                {
                  swaps: [swaps],
                },
              );
              expect(r.evaluations[0]!.status).toBe(
                i === typed.length ? "complete" : "on-track",
              );
            }
          },
        ),
        { numRuns: 80 },
      );
    },
  );
});

describe("alternatives of every content unit", () => {
  const repoRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../../..",
  );
  // the drills carried most alternatives; since the question track (S6) they
  // live on as e2e fixtures, which are content units like any other
  const contentDir = path.join(repoRoot, "content");
  const fixtureDir = path.join(repoRoot, "e2e", "fixtures", "content");
  const vocab = loadVocab(contentDir);
  const units = [
    ...buildIndex(contentDir).snippets,
    ...listSnippetFiles(fixtureDir).flatMap(
      (f) =>
        parseSnippetFile(
          readFileSync(path.join(fixtureDir, f), "utf8"),
          f,
          vocab,
        ).units,
    ),
  ];
  const withAlts = units.filter((s) => (s.alternatives ?? []).length > 0);

  it("has units with alternatives to check", () => {
    expect(withAlts.length).toBeGreaterThan(10);
  });

  it.each(withAlts.map((s) => [s.id, s] as const))("%s", (_id, s) => {
    const targets = [s.target, ...(s.alternatives ?? [])];
    for (let k = 0; k < targets.length; k++) {
      checkAlternatives(targets, k, false);
      checkAlternatives(targets, k, true);
    }
  });
});
