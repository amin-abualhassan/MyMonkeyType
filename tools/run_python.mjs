// Runs a Python script with the first Python >= 3.11 found (py launcher,
// python, python3), so package.json scripts work on Windows and elsewhere.
// usage: node tools/run_python.mjs <script.py> [args...]
import { spawnSync } from "node:child_process";

const CANDIDATES = [
  ["py", ["-3"]],
  ["python", []],
  ["python3", []],
];

function findPython() {
  for (const [cmd, pre] of CANDIDATES) {
    const probe = spawnSync(
      cmd,
      [...pre, "-c", "import sys; print(int(sys.version_info >= (3, 11)))"],
      { encoding: "utf8" },
    );
    if (probe.status === 0 && probe.stdout.trim() === "1") return [cmd, pre];
  }
  return null;
}

const found = findPython();
if (!found) {
  console.error(
    "Python 3.11+ not found. Install it with:\n  winget install -e --id Python.Python.3.12",
  );
  process.exit(1);
}
const [cmd, pre] = found;
const result = spawnSync(cmd, [...pre, ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, PYTHONUTF8: "1", PYTHONDONTWRITEBYTECODE: "1" },
});
process.exit(result.status ?? 1);
