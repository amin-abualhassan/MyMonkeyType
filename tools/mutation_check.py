"""Mutation spot-check for problem snippets (docs/PLAN_PHASE2.md Q8).

Picks N problem files added since a git ref (default: `main`, i.e. Phase 1)
with a seeded RNG, applies one small mutation at a time to each file's typed
region (a flipped comparison, an off-by-one, min/max, and/or, True/False, a
dropped return value...) and runs the file's own tests on the mutant. A
mutant the tests don't catch "survives"; each file gets up to 3 mutants.

Usage: python tools/mutation_check.py [--count 20] [--seed 2026] [--since main]
Exit code 0 when every picked file killed at least one mutant and no more
than 10% of all mutants survived; 1 otherwise. Never writes into content/.
"""

from __future__ import annotations

import argparse
import random
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from validate_snippets import TEST_RUNNER  # noqa: E402

# (pattern, replacement) pairs; each match site is a candidate mutation
OPERATORS: list[tuple[str, str]] = [
    (r"(?<![<>=!])<(?![<=])", "<="),
    (r"<=", "<"),
    (r"(?<![<>=!-])>(?![>=])", ">="),
    (r">=", ">"),
    (r"==", "!="),
    (r"!=", "=="),
    (r"\+ 1\b", "+ 2"),
    (r"- 1\b", "- 2"),
    (r"\bmin\(", "max("),
    (r"\bmax\(", "min("),
    (r"\band\b", "or"),
    (r"\bor\b", "and"),
    (r"\bTrue\b", "False"),
    (r"\bFalse\b", "True"),
    (r"\breturn (?!None\b)\S.*$", "return None"),
    (r"\[0\]", "[1]"),
    (r"\[-1\]", "[0]"),
]


def new_problem_files(since: str) -> list[Path]:
    old = set(
        subprocess.run(
            ["git", "ls-tree", "-r", "--name-only", since, "content/problems"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=True,
        ).stdout.split()
    )
    return sorted(
        p
        for p in (ROOT / "content" / "problems").glob("*.py")
        if p.relative_to(ROOT).as_posix() not in old
    )


def typed_lines(lines: list[str]) -> list[int]:
    out: list[int] = []
    inside = False
    for i, line in enumerate(lines):
        if "@type-start" in line:
            inside = True
        elif "@type-end" in line:
            inside = False
        elif inside and line.strip() and not line.strip().startswith("#"):
            out.append(i)
    return out


def sites(lines: list[str]) -> list[tuple[int, int, int, str]]:
    found: list[tuple[int, int, int, str]] = []
    for i in typed_lines(lines):
        code = lines[i].split("  #")[0]
        for pat, rep in OPERATORS:
            for m in re.finditer(pat, code):
                found.append((i, m.start(), m.end(), rep))
    return found


def run_tests(path: Path) -> bool:
    try:
        proc = subprocess.run(
            [sys.executable, "-c", TEST_RUNNER, str(path)],
            capture_output=True,
            text=True,
            timeout=60,
            cwd=str(path.parent),
        )
    except subprocess.TimeoutExpired:
        return False  # a mutant that hangs is caught too
    return proc.returncode == 0


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--count", type=int, default=20)
    ap.add_argument("--seed", type=int, default=2026)
    ap.add_argument("--since", default="main")
    ap.add_argument("--per-file", type=int, default=3)
    args = ap.parse_args()

    files = new_problem_files(args.since)
    rng = random.Random(args.seed)
    picked = rng.sample(files, min(args.count, len(files)))
    total = killed = 0
    weak: list[str] = []
    tmp = Path(tempfile.mkdtemp(prefix="mmt-mutants-"))
    try:
        for f in picked:
            lines = f.read_text(encoding="utf-8").split("\n")
            assert run_tests(f), f"{f.name}: tests fail before any mutation"
            candidates = sites(lines)
            rng.shuffle(candidates)
            results: list[str] = []
            file_killed = 0
            for i, a, b, rep in candidates[: args.per_file]:
                mutant = list(lines)
                mutant[i] = mutant[i][:a] + rep + mutant[i][b:]
                target = tmp / f.name
                target.write_text("\n".join(mutant), encoding="utf-8")
                survived = run_tests(target)
                total += 1
                if survived:
                    results.append(f"SURVIVED line {i + 1}: {mutant[i].strip()}")
                else:
                    killed += 1
                    file_killed += 1
                    results.append(f"killed   line {i + 1}: {mutant[i].strip()}")
            status = "ok" if file_killed else "NO MUTANT KILLED"
            if not file_killed:
                weak.append(f.name)
            print(f"{f.relative_to(ROOT).as_posix()}: {status}")
            for r in results:
                print(f"    {r}")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    rate = killed / total if total else 1.0
    print(
        f"mutation spot-check: {len(picked)} file(s), {killed}/{total} mutants "
        f"killed ({rate:.0%}); files with no mutant killed: {len(weak)}"
    )
    return 0 if not weak and rate >= 0.9 else 1


if __name__ == "__main__":
    sys.exit(main())
