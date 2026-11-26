/**
 * tools/validate_snippets.py: the checks the TS parser doesn't do (tests,
 * style, comments, asserts, prompts, ids). One temp content folder holds a
 * file per rule; the report must name each file with the expected message.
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

type Spec = {
  id: string;
  header?: string[];
  typed?: string[];
  tests?: string[];
  kind?: "algorithm" | "problem";
};

function snippet({
  id,
  header = [],
  typed,
  tests,
  kind = "algorithm",
}: Spec): string {
  return [
    "# ---",
    `# id: ${id}`,
    "# title: Sample",
    `# kind: ${kind}`,
    "# topics: [array]",
    "# difficulty: easy",
    ...header,
    "# ---",
    "",
    "",
    "# @type-start",
    ...(typed ?? ["def add(a: int, b: int) -> int:", "    return a + b"]),
    "",
    "",
    "# @type-end",
    "",
    "",
    "# @tests",
    ...(tests ?? [
      "def test_add():",
      "    assert add(1, 2) == 3",
      "    assert add(-1, 1) == 0",
      "    assert add(0, 0) == 0",
    ]),
    "",
  ].join("\n");
}

const FILES: Record<string, string> = {
  "algorithms/good.py": snippet({ id: "algo.good" }),
  "algorithms/failing.py": snippet({
    id: "algo.failing",
    tests: [
      "def test_add():",
      "    assert add(1, 2) == 3",
      "    assert add(1, 1) == 3",
      "    assert add(0, 0) == 0",
    ],
  }),
  "algorithms/hangs.py": snippet({
    id: "algo.hangs",
    tests: [
      "def test_add():",
      "    assert add(1, 2) == 3",
      "    assert add(0, 0) == 0",
      "    while True:",
      "        assert add(1, 1) == 2",
    ],
  }),
  "algorithms/no_tests.py": snippet({
    id: "algo.no-tests",
    tests: ["CHECK = add(1, 2) == 3"],
  }),
  "algorithms/few_asserts.py": snippet({
    id: "algo.few-asserts",
    tests: ["def test_add():", "    assert add(1, 2) == 3"],
  }),
  "algorithms/tabs.py": snippet({ id: "algo.tabs" }).replace(
    "    return a + b",
    "\treturn a + b",
  ),
  "algorithms/crlf.py": snippet({ id: "algo.crlf" }).replaceAll("\n", "\r\n"),
  "algorithms/trailing.py": snippet({ id: "algo.trailing" }).replace(
    "return a + b",
    "return a + b   ",
  ),
  "algorithms/comment.py": snippet({
    id: "algo.comment",
    typed: [
      "def add(a: int, b: int) -> int:",
      "    # add them",
      "    return a + b",
    ],
  }),
  "algorithms/why_comment.py": snippet({
    id: "algo.why-comment",
    typed: [
      "def add(a: int, b: int) -> int:",
      "    # why: ints never overflow in Python",
      "    return a + b",
    ],
  }),
  "algorithms/unformatted.py": snippet({ id: "algo.unformatted" }).replace(
    "def add(a: int, b: int)",
    "def add( a: int,b: int )",
  ),
  "algorithms/zz_duplicate.py": snippet({ id: "algo.good" }),
  "algorithms/dangling.py": snippet({
    id: "algo.dangling",
    header: ["# related: [algo.nowhere]"],
  }),
  "problems/copied.py": snippet({
    id: "lc.copied",
    kind: "problem",
    header: [
      "# leetcode: {id: 1, slug: two-sum}",
      "# prompt: Given an integer array nums and a target, return indices. Example 1: [2, 7].",
    ],
  }),
  "problems/long_prompt.py": snippet({
    id: "lc.long",
    kind: "problem",
    header: [
      "# leetcode: {id: 2, slug: add-two-numbers}",
      `# prompt: ${"word ".repeat(90).trim()}`,
    ],
  }),
};

const EXPECT: Record<string, string> = {
  "algorithms/failing.py": "tests failed",
  "algorithms/hangs.py": "timed out",
  "algorithms/no_tests.py": "no test_* functions",
  "algorithms/few_asserts.py": "need at least 3",
  "algorithms/tabs.py": "tab character",
  "algorithms/crlf.py": "CRLF line endings",
  "algorithms/trailing.py": "trailing whitespace",
  "algorithms/comment.py": "comment inside typed region",
  "algorithms/unformatted.py": "not ruff-formatted",
  "algorithms/zz_duplicate.py": "already used by algorithms/",
  "algorithms/dangling.py": "unknown id 'algo.nowhere'",
  "problems/copied.py": "looks copied",
  "problems/long_prompt.py": "max 400",
};

function validate(...files: string[]) {
  return spawnSync(
    "node",
    [
      path.join(repoRoot, "tools/run_python.mjs"),
      path.join(repoRoot, "tools/validate_snippets.py"),
      "--content-dir",
      dir,
      ...files,
    ],
    { encoding: "utf8", env: { ...process.env, MMT_VALIDATE_TIMEOUT: "3" } },
  );
}

/** stdout split into "file -> its problem lines". */
function sections(stdout: string): Record<string, string> {
  const out: Record<string, string> = {};
  let current = "";
  for (const line of stdout.split(/\r?\n/)) {
    if (/^\S.*\.py$/.test(line)) current = line.trim();
    else if (current && line.startsWith("  "))
      out[current] = `${out[current] ?? ""}${line}\n`;
  }
  return out;
}

beforeAll(() => {
  dir = mkdtempSync(path.join(os.tmpdir(), "mmt-validator-"));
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

describe("validate_snippets.py", () => {
  it(
    "passes a good file and allows '# why:' comments",
    { timeout: 60_000 },
    () => {
      const res = validate(
        path.join(dir, "algorithms/good.py"),
        path.join(dir, "algorithms/why_comment.py"),
      );
      expect(res.stdout + res.stderr).toContain("validate: OK, 2 file(s)");
      expect(res.status).toBe(0);
    },
  );

  it(
    "reports every rule violation and exits non-zero",
    { timeout: 120_000 },
    () => {
      const res = validate();
      expect(res.status).toBe(1);
      const found = sections(res.stdout);
      for (const [file, message] of Object.entries(EXPECT)) {
        expect(
          found[file] ?? `(no section for ${file})\n${res.stdout}`,
          file,
        ).toContain(message);
      }
      expect(found["algorithms/good.py"]).toBeUndefined();
      expect(found["algorithms/why_comment.py"]).toBeUndefined();
    },
  );
});
