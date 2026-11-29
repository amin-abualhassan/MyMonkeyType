"""Proves every question of one concept file (S2.2, the validator's column).

usage: python tools/grader/prove_file.py <spec.json>

The spec (written by tools/validate_snippets.py) is a normalised concept as
both parsers produce it. Prints one JSON object per problem found:
{"id": <question id>, "line": <line>, "message": <text>}; exit code 1 if
there were any. Runs in its own process, so graded code can't disturb the
validator; mutants that loop forever stop at the grader's step limit.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from grader import prove  # noqa: E402


def main() -> int:
    concept = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    failed = 0
    for q in concept["questions"]:
        try:
            found = prove(q)
        except Exception as ex:  # noqa: BLE001 (report, go on)
            found = [f"the proof raised {type(ex).__name__}: {ex}"]
        for message in found:
            failed += 1
            print(
                json.dumps(
                    {"id": q["id"], "line": q["line"], "message": message},
                    ensure_ascii=False,
                )
            )
            sys.stdout.flush()
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
