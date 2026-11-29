"""Mutation spot-check for syntax drills (Phase 2.5, D3.4).

usage: python tools/drill_mutation_check.py [--seed N] [--count N] [--all]

Picks drills at random (seeded), changes each answer slightly (a number off
by one, a comparison or arithmetic operator swapped, a slice step flipped,
a method swapped for a look-alike, a string changed, the last line dropped)
and runs the item's own checks (tools/drill_runner.py) on the mutant: they
must fail. Prints every mutant that survives (a check too weak to catch it)
and the kill rate. Exit code 1 when a drill has a mutant that survives and
no mutant that dies, so a drill whose check catches nothing fails the run.
"""

from __future__ import annotations

import argparse
import ast
import multiprocessing
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

sys.path.insert(0, str(Path(__file__).resolve().parent / "grader"))

from drill_runner import attempt, NOVALUE  # noqa: E402
from mutants import mutants  # noqa: E402 (shared with the question track)
from validate_snippets import (  # noqa: E402
    DEFAULT_CONTENT,
    load_vocab,
    parse_all,
)

MUTANT_TIMEOUT_S = 5


class Judge:
    """Runs `killed` in a worker process with a time limit: a mutant that
    loops forever counts as caught (it never gives the expected result)."""

    def __init__(self) -> None:
        self.pool = multiprocessing.Pool(1)

    def __call__(self, item: dict, preamble: str, code: str) -> bool:
        job = self.pool.apply_async(killed, (item, preamble, code))
        try:
            return job.get(timeout=MUTANT_TIMEOUT_S)
        except multiprocessing.TimeoutError:
            self.pool.terminate()
            self.pool = multiprocessing.Pool(1)
            return True

    def close(self) -> None:
        self.pool.terminate()


def killed(item: dict, preamble: str, code: str) -> bool:
    """Does the item's check catch this answer?"""
    if item.get("drillType") == "predict":
        try:
            if ast.literal_eval(code) == ast.literal_eval(item["answer"]):
                return False  # an equivalent literal is no mutant
        except (ValueError, SyntaxError):
            return True
    found, value = attempt(item, preamble, code, "mutant")
    if found:
        return True
    return item.get("expect") is not None and value is NOVALUE


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--seed", type=int, default=2026)
    ap.add_argument("--count", type=int, default=30)
    ap.add_argument("--all", action="store_true", help="every drill, not a sample")
    ap.add_argument("--mutants", type=int, default=3, help="mutants per drill")
    ap.add_argument(
        "--file",
        action="append",
        default=[],
        help="only drills in this file (path under content/ or absolute); repeatable",
    )
    args = ap.parse_args()

    content = DEFAULT_CONTENT
    parsed = parse_all(content, load_vocab(content))
    wanted = {Path(f).resolve().as_posix().lower() for f in args.file}
    drills = []
    for rel, (p, _, _) in parsed.items():
        if wanted and (content / rel).resolve().as_posix().lower() not in wanted:
            continue
        for u in p.units:
            if u["kind"] == "drill":
                drills.append((u, p.preamble))
    rng = random.Random(args.seed)
    chosen = drills if args.all else rng.sample(drills, min(args.count, len(drills)))
    total = dead = 0
    weak: list[str] = []
    judge = Judge()
    for u, preamble in chosen:
        item = {
            "id": u["id"],
            "drillType": u["drillType"],
            "prompt": u["prompt"],
            "setup": u["prefill"],
            "answer": u["target"],
            "alternatives": u["alternatives"],
            "expect": u["expect"],
            "expectStdout": u["expectStdout"],
            "check": u["check"],
        }
        ms = mutants(u["target"], fallback=False)
        rng.shuffle(ms)
        picked = ms[: args.mutants]
        kills = 0
        for what, code in picked:
            total += 1
            if judge(item, preamble, code):
                dead += 1
                kills += 1
            else:
                print(f"survived  {u['id']}: {what}\n          {code!r}")
        if picked and kills == 0:
            weak.append(u["id"])
    judge.close()
    rate = dead / total if total else 1.0
    print(
        f"drill mutants: {dead}/{total} killed ({rate:.0%}) over {len(chosen)} drill(s)"
    )
    if weak:
        print("drills whose check caught none of its mutants: " + ", ".join(weak))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
