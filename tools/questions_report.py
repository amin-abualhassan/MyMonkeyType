"""Question track S8: what the question content covers, against its targets.

usage: python tools/questions_report.py [--check]

Counts concepts and questions by type and by topic, the production share,
the choice questions whose options run against a `verify` spec, the problems
with a pattern question, and what has no concept yet: data structures and
algorithms (snippets no concept lists under `snippets:`) and `_vocab.yaml`
patterns no pattern question accepts and no `pattern.<name>` concept covers.
With --check, exits 1 when a target is missed.
"""

from __future__ import annotations

import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))

from questions import list_concept_files, parse_concept_file  # noqa: E402
from validate_snippets import (  # noqa: E402
    DEFAULT_CONTENT,
    load_vocab,
    parse_snippet_file,
)

PRODUCTION = {"write", "fill", "fix", "parsons"}
TARGETS = {
    "concepts": 220,
    "questions": 950,
    "write": 280,
    "predict": 120,
    "choice": 150,
    "fill": 100,
    "fix": 60,
    "parsons": 50,
    "trace": 60,
    "complexity": 80,
}


def snippet_units(folder: str, vocab: dict) -> list[str]:
    out = []
    for f in sorted((DEFAULT_CONTENT / folder).rglob("*.py")):
        rel = f.relative_to(DEFAULT_CONTENT).as_posix()
        parsed = parse_snippet_file(f.read_text(encoding="utf-8"), rel, vocab)
        out += [u["id"] for u in parsed.units]
    return out


def main() -> int:
    check = "--check" in sys.argv
    vocab = load_vocab(DEFAULT_CONTENT)
    concepts = []
    for rel in list_concept_files(DEFAULT_CONTENT):
        c, _ = parse_concept_file(
            (DEFAULT_CONTENT / rel).read_text(encoding="utf-8"), rel, vocab
        )
        if c is not None:
            concepts.append((rel, c))
    questions = [q for _, c in concepts for q in c["questions"]]
    by_type = Counter(q["type"] for q in questions)
    by_topic = Counter()
    for _, c in concepts:
        by_topic[c["topic"]] += len(c["questions"])
    missed: list[str] = []

    def target(name: str, have: int, want: int) -> str:
        if have < want:
            missed.append(f"{name}: {have} < {want}")
        return f"{have} (target {want}{'' if have >= want else ', MISSED'})"

    print(f"concepts: {target('concepts', len(concepts), TARGETS['concepts'])}")
    print(f"questions: {target('questions', len(questions), TARGETS['questions'])}")
    print("by type:")
    for t in (
        "write",
        "predict",
        "choice",
        "fill",
        "fix",
        "parsons",
        "trace",
        "pattern",
        "complexity",
    ):
        want = TARGETS.get(t)
        line = target(t, by_type[t], want) if want else str(by_type[t])
        print(f"  {t:<11}{line}")
    prod = sum(by_type[t] for t in PRODUCTION)
    share = prod / max(1, len(questions))
    if share < 0.5:
        missed.append(f"production share {share:.0%} < 50%")
    print(f"production share: {share:.0%} (target 50%)")
    choices = [q for q in questions if q["type"] == "choice"]
    verified = sum(1 for q in choices if q.get("verify"))
    vshare = verified / max(1, len(choices))
    if vshare < 0.4:
        missed.append(f"choice with verify {vshare:.0%} < 40%")
    print(
        f"choice with a verify spec: {verified}/{len(choices)} = {vshare:.0%} (target 40%)"
    )
    thin = [
        c["id"]
        for _, c in concepts
        if len(c["questions"]) < 3 or len({q["type"] for q in c["questions"]}) < 2
    ]
    if thin:
        missed.append(f"{len(thin)} concept(s) under 3 questions in 2 types")
    print(f"concepts under 3 questions / 2 types: {len(thin)} {thin[:5]}")

    problems = snippet_units("problems", vocab)
    canonical = [p for p in problems if p.count(".") == 1]
    with_pattern = {
        s
        for rel, c in concepts
        if rel.startswith("questions/problems/")
        and any(q["type"] == "pattern" for q in c["questions"])
        for s in c["snippets"]
    }
    no_pattern = [p for p in canonical if p not in with_pattern]
    if no_pattern:
        missed.append(f"{len(no_pattern)} problem(s) without a pattern question")
    print(
        f"problems with a pattern question: {len(canonical) - len(no_pattern)}/{len(canonical)} {no_pattern[:5]}"
    )

    linked = {s for _, c in concepts for s in c["snippets"]}
    for folder in ("data-structures", "algorithms"):
        units = snippet_units(folder, vocab)
        files = sorted({u.rsplit(".", 1)[0] if u.count(".") > 2 else u for u in units})
        bare = [u for u in units if u not in linked]
        bare_files = [
            f for f in files if not any(u == f or u.startswith(f + ".") for u in linked)
        ]
        if bare_files:
            missed.append(f"{folder}: {len(bare_files)} without a concept")
        print(
            f"{folder}: {len(units) - len(bare)}/{len(units)} units in a concept; without one: {bare_files[:8]}"
        )

    accepted = {p for q in questions if q["type"] == "pattern" for p in q["patterns"]}
    pattern_concepts = {
        c["id"].split(".", 1)[1] for _, c in concepts if c["id"].startswith("pattern.")
    }
    uncovered = [
        p for p in vocab["patterns"] if p not in accepted and p not in pattern_concepts
    ]
    if uncovered:
        missed.append(f"{len(uncovered)} vocabulary pattern(s) uncovered")
    print(
        f"vocabulary patterns covered: {len(vocab['patterns']) - len(uncovered)}/{len(vocab['patterns'])} {uncovered[:10]}"
    )

    print("by topic:")
    for topic, n in sorted(by_topic.items(), key=lambda kv: (-kv[1], kv[0])):
        print(f"  {topic:<20}{n}")
    if missed:
        print("missed: " + "; ".join(missed))
    return 1 if check and missed else 0


if __name__ == "__main__":
    sys.exit(main())
