import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseDeck } from "./decks.ts";
import { buildIndex } from "./indexer.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

describe("decks", () => {
  it("every deck in content/decks is valid", () => {
    const index = buildIndex(path.join(repoRoot, "content"));
    expect(index.problems.filter((p) => p.file.startsWith("decks/"))).toEqual([]);
    expect(index.decks.map((d) => d.id)).toEqual(["deck-graphs", "deck-hard-problems", "deck-python-idioms"]);
  });

  it("reads setup keys like the practice URL", () => {
    const { deck, problems } = parseDeck(
      "name: Mine\ndescription: test\nsetup:\n  kind: [problem, -idiom]\n  topic: [graph, heap]\n  topic.all: true\n  lines: 2-10\n  sort: weakest\n  size: 20m\n  until: 95\n  prefill: false\n",
      "decks/mine.yaml",
    );
    expect(problems).toEqual([]);
    expect(deck!.id).toBe("deck-mine");
    expect(deck!.builtIn).toBe(true);
    const s = deck!.data.setup;
    expect(s.filters.kinds).toEqual({ values: { problem: "include", idiom: "exclude" }, mode: "any" });
    expect(s.filters.topics!.mode).toBe("all");
    expect(s.filters.typedLines).toEqual({ min: 2, max: 10 });
    expect(s.sort).toBe("weakest");
    expect(s.session.size).toEqual({ kind: "minutes", n: 20 });
    expect(s.session.repeatUntilAccuracy).toBe(0.95);
    expect(s.session.prefill).toBe(false);
  });

  it.each([
    ["not: [valid", "invalid YAML"],
    ["- a list", "mapping"],
    ["description: x", "needs a 'name'"],
    ["name: A\ncolour: red", "unknown deck key"],
    ["name: A\nsetup:\n  topics: [graph]", "unknown setup key 'topics'"],
    ["name: A\nsetup:\n  kind: {a: 1}", "must be text"],
  ])("rejects %j", (text, message) => {
    const { deck, problems } = parseDeck(text, "decks/bad.yaml");
    expect(deck).toBeNull();
    expect(problems.map((p) => p.message).join(" | ")).toContain(message);
  });
});
