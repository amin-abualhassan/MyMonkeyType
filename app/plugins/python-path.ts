/**
 * The Python the grader workers run on: the first Python >= 3.11 found by
 * the same probe order as tools/run_python.mjs (py -3, python, python3), so
 * the app grades with the interpreter `pnpm validate` uses. Resolved to the
 * interpreter's own path (sys.executable), so a worker the server kills is
 * the Python process itself, not a launcher in front of it.
 */
import { spawnSync } from "node:child_process";

export const PYTHON_CANDIDATES: readonly (readonly [
  string,
  readonly string[],
])[] = [
  ["py", ["-3"]],
  ["python", []],
  ["python3", []],
];

let cached: string | null | undefined;

export function findPython(): string | null {
  if (cached !== undefined) return cached;
  const override = process.env["MMT_PYTHON"];
  if (override) return (cached = override);
  for (const [cmd, pre] of PYTHON_CANDIDATES) {
    const probe = spawnSync(
      cmd,
      [
        ...pre,
        "-c",
        "import sys; print(int(sys.version_info >= (3, 11))); print(sys.executable)",
      ],
      { encoding: "utf8", windowsHide: true },
    );
    if (probe.status !== 0) continue;
    const [ok, exe] = probe.stdout.trim().split(/\r?\n/);
    if (ok === "1" && exe) return (cached = exe.trim());
  }
  return (cached = null);
}
