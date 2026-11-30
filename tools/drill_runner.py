"""Runs the automatic checks of syntax drills (Phase 2.5, D2.3).

usage: python tools/drill_runner.py <spec.json>

The spec (written by validate_snippets.py) holds a drill file's preamble and
its items. Every item runs in a fresh namespace: preamble, setup, then the
answer (and, separately, each alternative). Prints one JSON object per line
for each problem found: {"id": <unit id>, "message": <text>}; exit code 1 if
there were any.

Checks:
- expect: the answer ends in an expression whose value equals
  ast.literal_eval(expect), with the same type at every level (dict items
  in order), and for a string the exact repr;
- expect_stdout: what the answer prints, exactly;
- check: a boolean expression that holds after the answer. In it,
  `rerun(name=value, ...)` runs the same code again (after the preamble,
  with those names instead of the setup) and gives the value of its last
  expression, or its variables as attributes when it ends in a statement:
  `rerun(s="A1, b2!") == "a1b2"` tries the answer on more than the setup's
  one input;
- predict: the answer is a literal; the code in the prompt's fenced block,
  run the same way, evaluates to it;
- fix: the buggy code in the prompt fails the item's checks (or raises), the
  answer passes them;
- translate: the original in the prompt passes the same checks, and when both
  end in an expression their values are equal;
- every alternative passes the same checks as the answer.

The rules live in tools/grader/grader.py (the one grader, question track
S1.2); this script only reads the spec and reports.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "grader"))

from grader import (  # noqa: E402
    NOVALUE,
    check_drill_item,
    drill_attempt as attempt,
    prompt_code,
    same_value,
)

__all__ = ["NOVALUE", "attempt", "check_drill_item", "prompt_code", "same_value"]


def main() -> int:
    spec = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    failed = 0
    for item in spec["items"]:
        for message in check_drill_item(item, spec["preamble"]):
            failed += 1
            print(json.dumps({"id": item["id"], "message": message}))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
