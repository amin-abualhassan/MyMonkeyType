/**
 * Runs the grader's pytest suite (tools/grader/test_grader.py) inside
 * `pnpm test`, with the Python `pnpm validate` uses.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);

it("grader pytest suite passes", () => {
  const r = spawnSync(
    "node",
    [
      "tools/run_python.mjs",
      "-m",
      "pytest",
      "tools/grader",
      "-q",
      "-p",
      "no:cacheprovider",
    ],
    { cwd: repoRoot, encoding: "utf8" },
  );
  const out = `${r.stdout}\n${r.stderr}`;
  expect(out, out).toMatch(/\d+ passed/);
  expect(r.status, out).toBe(0);
}, 120_000);
