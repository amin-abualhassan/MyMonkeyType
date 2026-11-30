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
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

# modules answers commonly use, loaded once so that each job's snapshot of
# loaded modules (grader.isolated) already holds them and the next job never
# pays for the import again
PRELOAD = (
    "bisect collections collections.abc copy dataclasses decimal enum fractions "
    "functools heapq itertools math operator random re statistics string "
    "textwrap typing"
).split()


def main() -> int:
    proto_in = os.fdopen(os.dup(0), "r", encoding="utf-8", newline="\n")
    proto_out = os.fdopen(os.dup(1), "w", encoding="utf-8", newline="\n")
    null = os.open(os.devnull, os.O_RDWR)
    os.dup2(null, 0)
    os.dup2(null, 1)
    sys.stdin = io.StringIO("")
    sys.stdout = io.StringIO()

    import grader  # noqa: PLC0415 (after the streams are moved)

    for name in PRELOAD:
        __import__(name)
    # graded code can't `import grader` (or the runner) and change how the
    # next answer is graded: the folder leaves sys.path and the modules leave
    # sys.modules (this process keeps its own references)
    sys.path.remove(HERE)
    for name in ("grader", "mutants"):  # mutants: imported by prove() only
        sys.modules.pop(name, None)
    threads = threading.active_count()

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
        except BaseException as ex:  # noqa: BLE001 (raise KeyboardInterrupt in an answer)
            result = {
                "ok": False,
                "kind": "exception",
                "reason": f"Raised {type(ex).__name__}.",
            }
        result["ms"] = round((time.perf_counter() - started) * 1000, 2)
        out = {"id": msg.get("id"), "result": result}
        # a thread the answer started keeps running: this worker retires
        # after the reply (the pool replaces it) instead of serving dirty
        if threading.active_count() > threads:
            out["recycle"] = True
        reply(out)
    return 0


if __name__ == "__main__":
    sys.exit(main())
