/**
 * tools/validate_snippets.py, Phase 2 rules (P2-3, P2-7): '# @blank' is the
 * one comment allowed besides '# why:', problems need a prefill, and the
 * report says which problem files carry a randomised cross-check.
 */
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
let dir = "";

function problem(
  id: string,
  slug: string,
  opts: { prefill: boolean; tests: string[] },
) {
  return [
    "# ---",
    `# id: ${id}`,
    "# title: Sample",
    "# kind: problem",
    "# topics: [array]",
    "# difficulty: easy",
    `# leetcode: {id: 9999, slug: ${slug}}`,
    "# prompt: Add two numbers and hand back their sum.",
    "# ---",
    "import random",
    "",
    "",
    ...(opts.prefill
      ? [
          "# @prefill-start",
          "def add(a: int, b: int) -> int:",
          "    # @prefill-end",
          "    # @type-start",
        ]
      : ["# @type-start"]),
    ...(opts.prefill ? [] : ["def add(a: int, b: int) -> int:"]),
    "    return a + b  # @blank",
    "    # @type-end",
    "",
    "",
    "# @tests",
    ...opts.tests,
    "",
  ].join("\n");
}

const BASIC = [
  "def test_add():",
  "    assert add(1, 2) == 3",
  "    assert add(-1, 1) == 0",
  "    assert add(0, 0) == 0",
];
const CROSS = [
  ...BASIC,
  "",
  "",
  "def brute_add(a, b):",
  "    return sum([a, b])",
  "",
  "",
  "def test_random():",
  "    rng = random.Random(7)",
  "    for _ in range(200):",
  "        a, b = rng.randint(-50, 50), rng.randint(-50, 50)",
  "        assert add(a, b) == brute_add(a, b)",
];
const FEW_CASES = CROSS.map((l) => l.replace("range(200)", "range(50)"));

const FILES: Record<string, string> = {
  "problems/with_cross.py": problem("lc.with-cross", "with-cross", {
    prefill: true,
    tests: CROSS,
  }),
  "problems/few_cases.py": problem("lc.few-cases", "few-cases", {
    prefill: true,
    tests: FEW_CASES,
  }),
  "problems/plain.py": problem("lc.plain", "plain", {
    prefill: true,
    tests: BASIC,
  }),
  "problems/no_prefill.py": problem("lc.no-prefill", "no-prefill", {
    prefill: false,
    tests: BASIC,
  }),
};

function validate(...args: string[]) {
  return spawnSync(
    "node",
    [
      path.join(repoRoot, "tools/run_python.mjs"),
      path.join(repoRoot, "tools/validate_snippets.py"),
      "--content-dir",
      dir,
      ...args,
    ],
    { encoding: "utf8" },
  );
}

beforeAll(() => {
  dir = mkdtempSync(path.join(os.tmpdir(), "mmt-validator2-"));
  copyFileSync(
    path.join(repoRoot, "content/_vocab.yaml"),
    path.join(dir, "_vocab.yaml"),
  );
  for (const [rel, text] of Object.entries(FILES)) {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    writeFileSync(path.join(dir, rel), text);
  }
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("validate_snippets.py, Phase 2 rules", () => {
  it(
    "allows '# @blank', requires a prefill on problems, reports cross-checks",
    { timeout: 120_000 },
    () => {
      const ok = validate(
        "--crosschecks",
        path.join(dir, "problems/with_cross.py"),
        path.join(dir, "problems/few_cases.py"),
        path.join(dir, "problems/plain.py"),
      );
      const out = ok.stdout + ok.stderr;
      expect(out).toContain("validate: OK, 3 file(s)");
      expect(out).toContain("cross-checks: 1 of 3 problem file(s)");
      expect(out).toMatch(/cross-check\s+problems\/with_cross\.py/);
      expect(out).toMatch(/none\s+problems\/few_cases\.py/);
      expect(ok.status).toBe(0);

      const bad = validate(path.join(dir, "problems/no_prefill.py"));
      expect(bad.stdout).toContain("needs a prefill");
      expect(bad.status).toBe(1);
    },
  );
});
