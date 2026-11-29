"""A warm grading worker (question track, S1.1).

Started and supervised by the dev server (`app/plugins/grader-pool.ts`), two
at a time. Protocol: JSON lines. Each request on stdin is
`{"id": n, "job": {...}}`; each reply on stdout is `{"id": n, "result": {...}}`.
The first line written is `{"ready": true, "pid": ..., "python": ...}`.

Jobs (all graded by `grader.py`, the only grading logic):
- `{"kind": "grade", "question": {...}, "answer": ...}`
- `{"kind": "solve", "source": ..., "editor": ..., "body": ..., "canonical": ...,
  "requires": [...], "forbids": [...]}`
- `{"kind": "ping"}`

Every job runs in a fresh globals dict with its output captured (64 KB each).
The protocol uses private copies of the process's stdin and stdout: the real
file descriptors 0 and 1 point at the null device, so graded code that reads
input or writes to the raw streams can't block or corrupt it. A job that runs
too long is ended by the server, which kills this process and starts another.
"""

from __future__ import annotations

import io
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))


def main() -> int:
    proto_in = os.fdopen(os.dup(0), "r", encoding="utf-8", newline="\n")
    proto_out = os.fdopen(os.dup(1), "w", encoding="utf-8", newline="\n")
    null = os.open(os.devnull, os.O_RDWR)
    os.dup2(null, 0)
    os.dup2(null, 1)
    sys.stdin = io.StringIO("")
    sys.stdout = io.StringIO()

    import grader  # noqa: PLC0415 (after the streams are moved)

    def reply(obj: dict) -> None:
        proto_out.write(json.dumps(obj, ensure_ascii=False, default=repr) + "\n")
        proto_out.flush()

    reply({"ready": True, "pid": os.getpid(), "python": sys.version.split()[0]})
    for line in proto_in:
        if not line.strip():
            continue
        started = time.perf_counter()
        try:
            msg = json.loads(line)
        except json.JSONDecodeError:
            reply(
                {
                    "id": None,
                    "result": {"ok": False, "kind": "invalid", "reason": "bad request"},
                }
            )
            continue
        job = msg.get("job") or {}
        try:
            kind = job.get("kind")
            if kind == "grade":
                result = grader.grade(job["question"], job.get("answer"))
                result["matchedStandard"] = grader.matched_standard(
                    job["question"], job.get("answer")
                )
            elif kind == "solve":
                result = grader.grade_solve(job)
            elif kind == "ping":
                result = {"ok": True, "kind": "pass", "reason": "pong"}
            else:
                result = {
                    "ok": False,
                    "kind": "invalid",
                    "reason": f"unknown job {kind!r}",
                }
        except Exception as ex:  # noqa: BLE001 (report, keep serving)
            result = {
                "ok": False,
                "kind": "invalid",
                "reason": f"grader error: {type(ex).__name__}: {ex}",
            }
        result["ms"] = round((time.perf_counter() - started) * 1000, 2)
        reply({"id": msg.get("id"), "result": result})
    return 0


if __name__ == "__main__":
    sys.exit(main())
