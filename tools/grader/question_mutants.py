"""Mutant answers for the code-graded questions of a content folder (S9,
`e2e:questions`; S8 mutation spot-check).

usage: python tools/grader/question_mutants.py <content-dir> [--per N]

Prints JSON {question id: [{"what": ..., "answer": ...}, ...]} with up to N
(default 3) mutant answers per write / fix / fill / parsons question, already
in the shape `/api/answer` takes: a mutant of the standard code (write, fix),
one blank's filler mutated (fill), the standard order with two lines swapped
or the last line dropped (parsons). Deterministic.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent))

from grader import parsons_lines, template_parts  # noqa: E402
from mutants import mutants  # noqa: E402
from questions import list_concept_files, parse_concept_file  # noqa: E402
from validate_snippets import load_vocab  # noqa: E402


def mutant_answers(q: dict, per: int) -> list[dict]:
    t = q["type"]
    out: list[dict] = []
    if t in ("write", "fix"):
        for what, code in mutants(q["answer"]):
            out.append({"what": what, "answer": code})
    elif t == "fill":
        _, standard = template_parts(q["template"])
        for i, filler in enumerate(standard):
            for what, code in mutants(filler.strip(), fallback=False):
                trial = list(standard)
                trial[i] = code
                out.append({"what": f"blank {i + 1}: {what}", "answer": trial})
        if not out:
            for i in range(len(standard)):
                trial = list(standard)
                trial[i] = "None"
                out.append({"what": f"blank {i + 1}: None", "answer": trial})
    elif t == "parsons":
        lines = parsons_lines(q)
        n = sum(1 for ln in lines if not ln["distractor"])
        std = [{"i": i, "indent": lines[i]["indent"]} for i in range(n)]
        for k in range(n - 1):
            swapped = list(std)
            swapped[k], swapped[k + 1] = swapped[k + 1], swapped[k]
            out.append(
                {
                    "what": f"lines {k + 1} and {k + 2} swapped",
                    "answer": {"lines": swapped},
                }
            )
        out.append({"what": "last line dropped", "answer": {"lines": std[:-1]}})
        if q.get("indent") == "user":
            for k in range(n):
                wrong = [dict(p) for p in std]
                wrong[k]["indent"] = wrong[k]["indent"] + 1
                out.append(
                    {
                        "what": f"line {k + 1} indented once more",
                        "answer": {"lines": wrong},
                    }
                )
    # spread the picks over the list (the first mutants all hit the first line)
    if len(out) > per:
        step = len(out) / per
        out = [out[int(i * step)] for i in range(per)]
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("content_dir")
    ap.add_argument("--per", type=int, default=3)
    args = ap.parse_args()
    content = Path(args.content_dir)
    vocab = load_vocab(content)
    result: dict[str, list[dict]] = {}
    for rel in list_concept_files(content):
        concept, _ = parse_concept_file(
            (content / rel).read_text(encoding="utf-8"), rel, vocab
        )
        if concept is None:
            continue
        for q in concept["questions"]:
            ms = mutant_answers(q, args.per)
            if ms:
                result[q["id"]] = ms
    sys.stdout.write(json.dumps(result, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
