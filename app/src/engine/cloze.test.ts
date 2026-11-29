import path from "node:path";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildIndex, loadApi } from "../content/indexer.ts";
import {
  CLOZE_STRATEGY_NAMES,
  DENSITY_SHARE,
  DENSITY_TOLERANCE,
  clozeBlanks,
  clozeCandidates,
  isBalanced,
  type Density,
} from "./cloze.ts";
import { lexPython } from "./tokens.ts";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const contentDir = path.join(repoRoot, "content");
const api = loadApi(contentDir);
const { snippets } = buildIndex(contentDir);

const CODE = [
  "    heap = [(0, src)]",
  "    while heap:",
  "        d, u = heapq.heappop(heap)",
  "        if d > dist[u]:",
  "            continue",
  "        for v, w in adj[u]:",
  "            if d + w < dist[v]:",
  "                dist[v] = d + w",
  "                heapq.heappush(heap, (dist[v], v))",
  "    return dist",
].join("\n");

const text = (t: string, g: { start: number; end: number }) =>
  t.slice(g.start, g.end);

describe("cloze candidates (P2-3)", () => {
  it("each strategy finds its kind of blank", () => {
    const of = (s: (typeof CLOZE_STRATEGY_NAMES)[number]) =>
      clozeCandidates({
        target: CODE,
        strategies: [s],
        density: "medium",
        seed: 1,
        api,
      }).map((c) => text(CODE, c));
    expect(of("api")).toEqual(["heappop", "heappush"]);
    expect(of("conditions")).toEqual([
      "heap",
      "d > dist[u]",
      "d + w < dist[v]",
    ]);
    expect(of("returns")).toEqual(["dist"]);
    expect(of("operators")).toEqual([">", "+", "<", "+"]);
    expect(of("args")).toEqual(
      expect.arrayContaining(["heap", "heap, (dist[v], v)"]),
    );
    expect(of("lines")).toContain("                dist[v] = d + w");
  });

  it("authored blanks: listed substrings (whole tokens) and marked lines", () => {
    const c = clozeCandidates({
      target: CODE,
      strategies: ["authored"],
      density: "medium",
      seed: 1,
      authored: { blanks: ["heapq.heappush", "dist"], blankLines: [6] },
      api,
    }).map((x) => text(CODE, x));
    expect(c).toContain("heapq.heappush");
    expect(c).toContain("            if d + w < dist[v]:");
    // "dist" as a whole token only (never inside another name)
    expect(c.filter((x) => x === "dist").length).toBe(5);
  });

  it("candidates never split a token, balance brackets and stay on one line", () => {
    for (const s of snippets) {
      const toks = lexPython(s.target);
      const starts = new Set(toks.map((t) => t.start));
      const ends = new Set(toks.map((t) => t.end));
      for (const c of clozeCandidates({
        target: s.target,
        strategies: [...CLOZE_STRATEGY_NAMES],
        density: "medium",
        seed: 1,
        api,
        authored: { blanks: s.blanks, blankLines: s.blankLines },
      })) {
        const t = text(s.target, c);
        expect(t.includes("\n"), s.id).toBe(false);
        expect(isBalanced(t), `${s.id}: ${t}`).toBe(true);
        const lineStart = c.start === 0 || s.target[c.start - 1] === "\n";
        if (!lineStart) expect(starts.has(c.start), `${s.id}: ${t}`).toBe(true);
        expect(ends.has(c.end), `${s.id}: ${t}`).toBe(true);
      }
    }
  });
});

describe("cloze blanks", () => {
  it("are reproducible by seed and differ across seeds", () => {
    const run = (seed: number) =>
      clozeBlanks({
        target: CODE,
        strategies: [...CLOZE_STRATEGY_NAMES],
        density: "medium",
        seed,
        api,
      }).gaps;
    expect(run(7)).toEqual(run(7));
    const patterns = new Set(
      Array.from({ length: 12 }, (_, i) => JSON.stringify(run(i + 1))),
    );
    expect(patterns.size).toBeGreaterThan(1);
  });

  it("authored blanks come first", () => {
    const b = clozeBlanks({
      target: CODE,
      strategies: [...CLOZE_STRATEGY_NAMES],
      density: "low",
      seed: 3,
      authored: { blanks: ["heapq.heappush"] },
      api,
    });
    expect(b.gaps.some((g) => text(CODE, g).includes("heapq.heappush"))).toBe(
      true,
    );
    expect(b.strategies[0]).toBe("authored");
  });

  it("density lands within ±5% on every snippet with enough to blank", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...snippets.filter((s) => s.effectiveChars >= 150)),
        fc.constantFrom<Density>("low", "medium", "high"),
        fc.integer({ min: 1, max: 1_000_000 }),
        (s, density, seed) => {
          const b = clozeBlanks({
            target: s.target,
            strategies: [...CLOZE_STRATEGY_NAMES],
            density,
            seed,
            api,
          });
          expect(b.share).toBeLessThanOrEqual(
            DENSITY_SHARE[density] + DENSITY_TOLERANCE + 1e-9,
          );
          expect(b.share).toBeGreaterThanOrEqual(
            DENSITY_SHARE[density] - DENSITY_TOLERANCE - 1e-9,
          );
        },
      ),
      { numRuns: 300 },
    );
  });

  it("a bare literal with no candidate still gets a blank (its line)", () => {
    for (const target of ["11", "[]", "None", "  -4"]) {
      const b = clozeBlanks({
        target,
        strategies: [...CLOZE_STRATEGY_NAMES],
        density: "medium",
        seed: 3,
        api,
      });
      expect(
        b.gaps.map((g) => ({ start: g.start, end: g.end })),
        target,
      ).toEqual([
        { start: target.length - target.trim().length, end: target.length },
      ]);
    }
  });

  it("blanks never touch or overlap, and every snippet gets at least one", () => {
    for (const s of snippets) {
      const b = clozeBlanks({
        target: s.target,
        strategies: [...CLOZE_STRATEGY_NAMES],
        density: "medium",
        seed: 11,
        api,
      });
      expect(b.gaps.length, s.id).toBeGreaterThan(0);
      for (let i = 1; i < b.gaps.length; i++)
        expect(b.gaps[i]!.start, s.id).toBeGreaterThan(b.gaps[i - 1]!.end);
    }
  });
});
