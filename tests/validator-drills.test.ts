/**
 * tools/validate_snippets.py + tools/drill_runner.py, Phase 2.5 (D2.3): every
 * drill item runs setup, then its answer (and each alternative) in a fresh
 * namespace, and its expect / expect_stdout / check must hold; predict, fix
 * and translate items are checked against the code in their prompt; a
 * re-solve variant also passes its canonical problem's tests.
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
import {
  DRILL_FILES,
  drillFile,
  FIX,
  PREDICT,
  PRINTS,
  REVERSE,
  TRANSLATE,
  type DrillItem,
} from "./fixtures/drills.ts";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
let dir = "";

const swap = (item: DrillItem, from: string, to: string): DrillItem => ({
  header: item.header.map((l) => l.replace(from, to)),
  code: item.code.map((l) => l.replace(from, to)),
});
const header = (item: DrillItem, from: string, to: string): DrillItem => ({
  header: item.header.map((l) => l.replace(from, to)),
  code: item.code,
});
const code = (item: DrillItem, from: string, to: string): DrillItem => ({
  header: item.header,
  code: item.code.map((l) => l.replace(from, to)),
});

/** file name -> [item, substring the report must contain] */
const BROKEN: Record<string, [DrillItem, string]> = {
  expect_wrong: [header(REVERSE, "'dlroW ,olleH'", "'olleH'"), "!= expect"],
  expect_quotes: [
    header(REVERSE, `"'dlroW ,olleH'"`, `'"dlroW ,olleH"'`),
    "not written as repr prints it",
  ],
  expect_type: [header(PREDICT, '"-4"', '"-4.0"'), "!= expect"],
  stdout_wrong: [header(PRINTS, "2\\n1\\n0\\n", "2\\n1\\n"), "printed"],
  check_false: [header(TRANSLATE, "[1, 4, 9]", "[1, 4, 8]"), "check is false"],
  alt_wrong: [code(REVERSE, '"".join(reversed(s))', "s[::1]"), "alternative 1"],
  predict_not_literal: [
    code(PREDICT, "-4", "-7 // 2"),
    "must be a Python literal",
  ],
  predict_mismatch: [swap(PREDICT, "-4", "-3"), "prompt code"],
  predict_no_fence: [
    {
      header: PREDICT.header.filter((l) => !l.includes("```")),
      code: PREDICT.code,
    },
    "fenced code block",
  ],
  fix_not_caught: [
    header(FIX, "grid = [[0] * 2] * 2", "grid = [[0] * 2 for _ in range(2)]"),
    "the bug is not caught",
  ],
  translate_original_wrong: [
    header(TRANSLATE, "res.append(x * x)", "res.append(x + x)"),
    "original: check is false",
  ],
  // rerun(...) in a check tries the code on other values: "aba" is its own
  // reverse, so the wrong alternative `s[:]` is caught only by the rerun
  check_rerun: [
    {
      header: [
        "- id: rev",
        "  title: Reverse",
        "  drill_type: write",
        "  prompt: Reverse `s`.",
        `  expect: "'aba'"`,
        '  check: rerun(s="ab") == "ba"',
      ],
      code: [
        "# @item rev",
        "# @setup",
        's = "aba"',
        "# @answer",
        "s[::-1]",
        "# @alt",
        "s[:]",
      ],
    },
    "alternative 1: check is false",
  ],
  // review finding: the type must match at every level, dict items in order
  predict_nested_type: [
    {
      header: [
        "- id: halves",
        "  title: Division makes floats",
        "  drill_type: predict",
        "  prompt: |-",
        "    What does this evaluate to?",
        "    ```python",
        "    [x / 1 for x in [1, 2]]",
        "    ```",
        '  expect: "[1, 2]"',
      ],
      code: ["# @item halves", "[1, 2]"],
    },
    "prompt code",
  ],
  expect_dict_order: [
    {
      header: [
        "- id: order",
        "  title: A dict in order",
        "  drill_type: write",
        "  prompt: Make the dict.",
        `  expect: "{'a': 2, 'b': 1}"`,
      ],
      code: ["# @item order", '{"b": 1, "a": 2}'],
    },
    "!= expect",
  ],
  translate_unchanged: [
    {
      header: [
        ...TRANSLATE.header.slice(0, 4),
        "    As one comprehension:",
        "    ```python",
        "    res = [x * x for x in nums]",
        "    ```",
        "  check: res == [1, 4, 9]",
      ],
      code: TRANSLATE.code,
    },
    "unchanged",
  ],
};

const CANONICAL = [
  "# ---",
  "# id: lc.add-two",
  "# title: Add two",
  "# kind: problem",
  "# topics: [math]",
  "# difficulty: easy",
  "# leetcode: {id: 9998, slug: add-two}",
  "# prompt: Add two numbers and hand back their sum.",
  "# ---",
  "# @prefill-start",
  "class Solution:",
  "    def add(self, a: int, b: int) -> int:",
  "        # @prefill-end",
  "        # @type-start",
  "        return a + b",
  "",
  "",
  "# @type-end",
  "",
  "",
  "# @tests",
  "def test_add():",
  "    assert Solution().add(1, 2) == 3",
  "    assert Solution().add(-1, 1) == 0",
  "    assert Solution().add(5, 5) == 10",
  "",
].join("\n");

/** A variant whose own tests pass but whose answer breaks the canonical ones. */
function variant(body: string): string {
  return [
    "# ---",
    "# id: lc.add-two.resolve-sum",
    "# title: Add two (re-solve with sum)",
    "# kind: problem",
    "# topics: [math]",
    "# difficulty: easy",
    "# leetcode: {id: 9998, slug: add-two}",
    "# prompt: Re-solve Add two with the built-in sum.",
    "# variant_of: lc.add-two",
    "# drill_type: resolve",
    "# recall: true",
    "# ---",
    "# @prefill-start",
    "class Solution:",
    "    def add(self, a: int, b: int) -> int:",
    "        # @prefill-end",
    "        # @type-start",
    `        ${body}`,
    "",
    "",
    "# @type-end",
    "",
    "",
    "# @tests",
    "def test_own():",
    "    assert Solution().add(1, 2) == 3",
    "    assert Solution().add(0, 3) == 3",
    "    assert Solution().add(2, 1) == 3",
    "",
  ].join("\n");
}

function validate(...files: string[]) {
  return spawnSync(
    "node",
    [
      path.join(repoRoot, "tools/run_python.mjs"),
      path.join(repoRoot, "tools/validate_snippets.py"),
      "--content-dir",
      dir,
      ...files.map((f) => path.join(dir, f)),
    ],
    { encoding: "utf8" },
  );
}

beforeAll(() => {
  dir = mkdtempSync(path.join(os.tmpdir(), "mmt-validator-drills-"));
  copyFileSync(
    path.join(repoRoot, "content/_vocab.yaml"),
    path.join(dir, "_vocab.yaml"),
  );
  const files: Record<string, string> = {
    ...DRILL_FILES,
    "problems/add_two.py": CANONICAL,
    "problems/add_two_sum_ok.py": variant("return sum([a, b])"),
    "problems/add_two_sum_bad.py": variant("return 3").replace(
      "lc.add-two.resolve-sum",
      "lc.add-two.resolve-bad",
    ),
  };
  // @dataclass needs its module in sys.modules (a finding of the R3 writers)
  files["drills/dataclass_item.py"] = drillFile(
    "drill.dataclass-item",
    [
      {
        header: [
          "- id: point",
          "  title: A dataclass",
          "  drill_type: write",
          "  prompt: Make an ordered dataclass `P` with an int `a`.",
          '  check: "P(1) < P(2) and P(3).a == 3"',
        ],
        code: [
          "# @item point",
          "@dataclass(order=True)",
          "class P:",
          "    a: int",
          "",
        ],
      },
    ],
    { preamble: ["from dataclasses import dataclass", "", ""] },
  );
  files["drills/state_items.py"] = drillFile(
    "drill.state-items",
    [
      {
        header: [
          "- id: low-limit",
          "  title: A low recursion limit",
          "  drill_type: write",
          "  prompt: Set the recursion limit to 120.",
          "  check: sys.getrecursionlimit() == 120",
        ],
        code: ["# @item low-limit", "sys.setrecursionlimit(120)", ""],
      },
      {
        header: [
          "- id: deep",
          "  title: Deep recursion",
          "  drill_type: write",
          "  prompt: Recurse 400 levels deep.",
          '  expect: "400"',
        ],
        code: [
          "# @item deep",
          "def depth(n):",
          "    return 0 if n == 0 else 1 + depth(n - 1)",
          "",
          "",
          "depth(400)",
        ],
      },
      {
        // a check that calls a function which updates a global, then reads
        // it (drill.functions.global-fix): it runs in the item's namespace
        header: [
          "- id: counter",
          "  title: A global counter",
          "  drill_type: write",
          "  prompt: Add to the global `total` and return it.",
          "  check: add(5) == 5 and add(2) == 7 and total == 7",
        ],
        code: [
          "# @item counter",
          "total = 0",
          "",
          "",
          "def add(x):",
          "    global total",
          "    total += x",
          "    return total",
          "",
        ],
      },
    ],
    { preamble: ["import sys", "", ""] },
  );
  for (const [name, [item]] of Object.entries(BROKEN)) {
    files[`drills/${name}.py`] = drillFile(`drill.${name.replace(/_/g, "-")}`, [
      item,
    ]);
  }
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    writeFileSync(path.join(dir, rel), text);
  }
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("validate_snippets.py, drills (D2.3)", () => {
  it("passes a drill file using every check", { timeout: 120_000 }, () => {
    const r = validate("drills/sample_drills.py");
    expect(r.stdout + r.stderr).toContain(
      "validate: OK, 1 file(s), 5 practice unit(s)",
    );
    expect(r.status).toBe(0);
  });

  it(
    "puts the recursion limit back after each item; checks see the item's globals",
    { timeout: 120_000 },
    () => {
      // review finding: a low limit set by one item broke the next one
      const r = validate("drills/state_items.py");
      expect(r.stdout + r.stderr).toContain("validate: OK, 1 file(s)");
      expect(r.status).toBe(0);
    },
  );

  it("runs dataclasses in drill code", { timeout: 120_000 }, () => {
    const r = validate("drills/dataclass_item.py");
    expect(r.stdout + r.stderr).toContain("validate: OK, 1 file(s)");
  });

  it.each(Object.entries(BROKEN))(
    "catches %s",
    { timeout: 120_000 },
    (name, [, message]) => {
      const r = validate(`drills/${name}.py`);
      expect(r.stdout).toContain(message);
      expect(r.status).toBe(1);
    },
  );

  it(
    "runs a re-solve variant against its canonical problem's tests",
    { timeout: 120_000 },
    () => {
      const ok = validate("problems/add_two.py", "problems/add_two_sum_ok.py");
      expect(ok.stdout + ok.stderr).toContain("validate: OK, 2 file(s)");
      const bad = validate("problems/add_two_sum_bad.py");
      expect(bad.stdout).toContain("canonical problem's tests failed");
      expect(bad.status).toBe(1);
    },
  );
});
