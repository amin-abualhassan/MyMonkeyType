/**
 * docs/sources/drills-coverage.md (D3.1): every sheet item maps to a unit
 * that exists and is tagged `seed`, and every `seed` unit is in the table.
 * The re-solve rows name existing `resolve` variants.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { buildIndex } from "../app/src/content/indexer.ts";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const doc = readFileSync(
  path.join(repoRoot, "docs/sources/drills-coverage.md"),
  "utf8",
);
const { snippets } = buildIndex(path.join(repoRoot, "content"));
const byId = new Map(snippets.map((s) => [s.id, s]));

/** Unit ids in the table rows of one section (the backticked third cell). */
function ids(section: string): { sheet: string; id: string }[] {
  const part = doc.split(`## ${section}`)[1]!.split("\n## ")[0]!;
  return part
    .split("\n")
    .filter((l) => /^\| [0-9A-Z]/.test(l))
    .map((l) => {
      const cells = l.split("|").map((c) => c.trim());
      return { sheet: cells[1]!, id: cells[3]! };
    })
    .filter((r) => /^`[^`]+`$/.test(r.id))
    .map((r) => ({ ...r, id: r.id.slice(1, -1) }));
}

describe("drill sheet coverage", () => {
  const seeds = ids("Sets 1–7");

  it("covers all 67 items of sets 1–7 (two-part items split)", () => {
    expect(new Set(seeds.map((r) => r.sheet)).size).toBe(67);
    expect(seeds).toHaveLength(69);
  });

  it("every row names a drill tagged seed, and every seed drill is a row", () => {
    for (const r of seeds) {
      const s = byId.get(r.id);
      expect(s, `${r.sheet} → ${r.id}`).toBeDefined();
      expect(s!.kind).toBe("drill");
      expect(s!.tags, r.id).toContain("seed");
    }
    const tagged = snippets
      .filter((s) => s.tags.includes("seed"))
      .map((s) => s.id)
      .sort();
    expect(tagged).toEqual(seeds.map((r) => r.id).sort());
  });

  it("the re-solve rows are resolve variants", () => {
    const rows = ids("Re-solve from blank");
    expect(rows.length).toBeGreaterThanOrEqual(8);
    for (const r of rows) {
      const s = byId.get(r.id);
      expect(s, r.id).toBeDefined();
      expect(s!.drillType).toBe("resolve");
      expect(s!.recall).toBe(true);
      expect(byId.has(s!.variantOf!)).toBe(true);
    }
  });
});
