"""Question track S6: writes content/questions/_migration.yaml.

usage: python tools/build_migration.py [--check]

Every old drill id (tests/fixtures/drill-ids.json, frozen before the drills
left content/) maps to the question that took it over: the question with
the drill's item id in a concept file under content/questions/python/<set>/
(the converted questions keep their drill's id). With --check, exits 1 when
a drill has no question (and writes nothing).
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))

from questions import list_concept_files, parse_concept_file  # noqa: E402
from validate_snippets import DEFAULT_CONTENT, load_vocab  # noqa: E402

IDS = ROOT / "tests" / "fixtures" / "drill-ids.json"
OUT = DEFAULT_CONTENT / "questions" / "_migration.yaml"


def main() -> int:
    check = "--check" in sys.argv
    drill_ids: list[str] = json.loads(IDS.read_text(encoding="utf-8"))
    vocab = load_vocab(DEFAULT_CONTENT)
    by_set: dict[str, dict[str, str]] = {}
    for rel in list_concept_files(DEFAULT_CONTENT):
        parts = rel.split("/")
        if len(parts) < 4 or parts[1] != "python":
            continue
        concept, _ = parse_concept_file(
            (DEFAULT_CONTENT / rel).read_text(encoding="utf-8"), rel, vocab
        )
        if concept is None:
            continue
        for q in concept["questions"]:
            by_set.setdefault(parts[2], {})[q["qid"]] = q["id"]
    lines = [
        "# Question track S6: old drill item id -> the question that took it over.",
        "# Written by tools/build_migration.py; drill attempts in history count",
        "# towards these questions' concept cards.",
    ]
    missing = []
    for did in drill_ids:
        _, set_id, item = did.split(".", 2)
        qid = by_set.get(set_id, {}).get(item)
        if qid is None:
            missing.append(did)
            continue
        lines.append(f"{did}: {qid}")
    if missing:
        print(f"{len(missing)} drill(s) without a question: {', '.join(missing[:20])}")
        if check:
            return 1
    if not check:
        OUT.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
        print(
            f"{OUT.relative_to(ROOT).as_posix()}: {len(drill_ids) - len(missing)} of {len(drill_ids)} drills mapped"
        )
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
