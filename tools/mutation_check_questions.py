"""Mutation spot-check for the question track (S8).

usage: python tools/mutation_check_questions.py [--seed N] [--count N] [--all]
                                                [--mutants N] [--file PATH ...]

Picks code-graded questions (write, fix, fill, parsons) at random (seeded),
mutates each standard answer (tools/grader/question_mutants.py: an operator
or a look-alike method swapped, a number off by one, a filler mutated, two
lines swapped…) and grades every mutant with the shared grader: the spec
must fail it. Prints every surviving mutant and the kill rate. Exit code 1
when a question has mutants and none of them dies.
"""

from __future__ import annotations

import argparse
import multiprocessing
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "grader"))

from grader import PROOF_STEPS, grade  # noqa: E402
from question_mutants import mutant_answers  # noqa: E402
from questions import list_concept_files, parse_concept_file  # noqa: E402
from validate_snippets import DEFAULT_CONTENT, load_vocab  # noqa: E402

CODE_TYPES = ("write", "fix", "fill", "parsons")
MUTANT_TIMEOUT_S = 10


def killed(q: dict, answer) -> bool:
    return not grade(q, answer, steps=PROOF_STEPS)["ok"]


class Judge:
    """Grades in a worker process: a mutant that hangs counts as caught."""

    def __init__(self) -> None:
        self.pool = multiprocessing.Pool(1)

    def __call__(self, q: dict, answer) -> bool:
        job = self.pool.apply_async(killed, (q, answer))
        try:
            return job.get(timeout=MUTANT_TIMEOUT_S)
        except multiprocessing.TimeoutError:
            self.pool.terminate()
            self.pool = multiprocessing.Pool(1)
            return True

    def close(self) -> None:
        self.pool.terminate()


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--seed", type=int, default=2026)
    ap.add_argument("--count", type=int, default=50)
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--mutants", type=int, default=3)
    ap.add_argument("--file", action="append", default=[])
    args = ap.parse_args()
    vocab = load_vocab(DEFAULT_CONTENT)
    wanted = {Path(f).resolve().as_posix().lower() for f in args.file}
    pool: list[dict] = []
    for rel in list_concept_files(DEFAULT_CONTENT):
        if (
            wanted
            and (DEFAULT_CONTENT / rel).resolve().as_posix().lower() not in wanted
        ):
            continue
        concept, _ = parse_concept_file(
            (DEFAULT_CONTENT / rel).read_text(encoding="utf-8"), rel, vocab
        )
        if concept is None:
            continue
        pool += [q for q in concept["questions"] if q["type"] in CODE_TYPES]
    rng = random.Random(args.seed)
    chosen = (
        pool if args.all or wanted else rng.sample(pool, min(args.count, len(pool)))
    )
    judge = Judge()
    total = dead = 0
    weak: list[str] = []
    try:
        for q in chosen:
            ms = mutant_answers(q, args.mutants)
            kills = 0
            for m in ms:
                total += 1
                if judge(q, m["answer"]):
                    dead += 1
                    kills += 1
                else:
                    print(f"survived  {q['id']}: {m['what']}")
            if ms and kills == 0:
                weak.append(q["id"])
    finally:
        judge.close()
    rate = dead / total if total else 1.0
    print(
        f"question mutants: {dead}/{total} killed ({rate:.0%}) over {len(chosen)} question(s)"
    )
    if weak:
        print("questions whose spec caught none of its mutants: " + ", ".join(weak))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
