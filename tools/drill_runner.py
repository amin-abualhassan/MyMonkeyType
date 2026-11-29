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
"""

from __future__ import annotations

import ast
import contextlib
import io
import json
import re
import sys
import textwrap
import types
from pathlib import Path

NOVALUE = object()
FENCE = re.compile(r"```[A-Za-z0-9_+-]*[ \t]*\n(.*?)\n[ \t]*```", re.DOTALL)


def prompt_code(prompt: str | None) -> str | None:
    """The first fenced code block of a prompt (dedented), or None."""
    m = FENCE.search(prompt or "")
    return textwrap.dedent(m.group(1)) if m else None


def run(code: str, ns: dict, name: str) -> tuple[object, str]:
    """exec code in ns; the value of its last statement if that is an
    expression (else NOVALUE), and everything it printed."""
    tree = ast.parse(code, filename=name)
    last = None
    if tree.body and isinstance(tree.body[-1], ast.Expr):
        last = ast.Expression(tree.body.pop().value)
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec(compile(tree, name, "exec"), ns)  # noqa: S102 (running drill code is the point)
        value = eval(compile(last, name, "eval"), ns) if last is not None else NOVALUE
    return value, buf.getvalue()


def same_value(a: object, b: object) -> bool:
    """Equal, with the same type at every level (review finding): [1, 2] is
    not [1.0, 2.0] or [True, 2], and a dict's items come in the same order
    (the order it prints in)."""
    if type(a) is not type(b):
        return False
    if isinstance(a, (list, tuple)):
        return len(a) == len(b) and all(same_value(x, y) for x, y in zip(a, b))
    if isinstance(a, dict):
        return len(a) == len(b) and all(
            same_value(ka, kb) and same_value(va, vb)
            for (ka, va), (kb, vb) in zip(a.items(), b.items())
        )
    if isinstance(a, (set, frozenset)):
        return len(a) == len(b) and all(any(same_value(x, y) for y in b) for x in a)
    return a == b


@contextlib.contextmanager
def isolated():
    """Process-wide state one item's code may change (the recursion limit,
    sys.stdin) is put back before the next item runs (review finding)."""
    limit = sys.getrecursionlimit()
    stdin = sys.stdin
    try:
        yield
    finally:
        sys.setrecursionlimit(limit)
        sys.stdin = stdin


def fresh(preamble: str, setup: str) -> dict:
    # a real, registered module: `@dataclass` (and anything else that looks
    # its class's module up in sys.modules) works in drill code
    mod = types.ModuleType("__drill__")
    sys.modules["__drill__"] = mod
    ns: dict = mod.__dict__
    with contextlib.redirect_stdout(io.StringIO()):
        exec(compile(preamble, "<preamble>", "exec"), ns)  # noqa: S102
        if setup:
            exec(compile(setup, "<setup>", "exec"), ns)  # noqa: S102
    return ns


def rerunner(preamble: str, code: str, name: str):
    """`rerun(**names)` for a check: the same code on other inputs (review
    finding: one input let `isalpha` pass for `isalnum`)."""

    def rerun(**names: object) -> object:
        with isolated():
            ns = fresh(preamble, "")
            ns.update(names)
            value, _ = run(code, ns, f"{name} (rerun)")
        if value is not NOVALUE:
            return value
        return types.SimpleNamespace(
            **{k: v for k, v in ns.items() if not k.startswith("__")}
        )

    return rerun


def judge(
    item: dict, value: object, out: str, ns: dict, rerun: object = None
) -> list[str]:
    """Problems with one run's result against the item's expect / stdout / check."""
    found: list[str] = []
    expect = item.get("expect")
    if expect is not None:
        try:
            want = ast.literal_eval(expect)
        except (ValueError, SyntaxError):
            return [f"expect {expect!r} is not a Python literal"]
        if value is NOVALUE:
            found.append("expect is set but the code does not end in an expression")
        elif not same_value(value, want):
            found.append(f"value {value!r} ({type(value).__name__}) != expect {expect}")
        elif isinstance(value, str) and repr(value) != expect:
            found.append(f"expect {expect} is not written as repr prints it: {value!r}")
    stdout = item.get("expectStdout")
    if stdout is not None and out != stdout:
        found.append(f"printed {out!r}, expected {stdout!r}")
    check = item.get("check")
    if check is not None:
        # evaluated in the drill's own namespace (a function the check calls
        # may update a global the check then reads: drill.functions.global-fix);
        # `rerun` is lent to it for the check only
        missing = object()
        before = ns.get("rerun", missing)
        if rerun is not None:
            ns["rerun"] = rerun
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                ok = eval(compile(check, "<check>", "eval"), ns)
        except Exception as ex:  # noqa: BLE001 (any failure of the check)
            found.append(f"check raised {type(ex).__name__}: {ex}")
        else:
            if not ok:
                found.append(f"check is false: {check}")
        finally:
            if before is missing:
                ns.pop("rerun", None)
            else:
                ns["rerun"] = before
    return found


def attempt(item: dict, preamble: str, code: str, name: str):
    """Runs code after preamble + setup: (problems, value)."""
    with isolated():
        try:
            ns = fresh(preamble, item.get("setup", ""))
        except Exception as ex:  # noqa: BLE001
            return [f"preamble or setup raised {type(ex).__name__}: {ex}"], NOVALUE
        try:
            value, out = run(code, ns, name)
        except Exception as ex:  # noqa: BLE001
            return [f"{name} raised {type(ex).__name__}: {ex}"], NOVALUE
        rerun = rerunner(preamble, code, name)
        return judge(item, value, out, ns, rerun), value


def check_item(item: dict, preamble: str) -> list[str]:
    problems: list[str] = []
    dt = item.get("drillType")
    answers = [("answer", item["answer"])] + [
        (f"alternative {j + 1}", a) for j, a in enumerate(item.get("alternatives", []))
    ]
    values: list[object] = []
    for name, code in answers:
        if dt == "predict":
            try:
                ast.literal_eval(code)
            except (ValueError, SyntaxError):
                problems.append(f"{name} of a predict drill must be a Python literal")
                values.append(NOVALUE)
                continue
        found, value = attempt(item, preamble, code, name)
        problems += [f"{name}: {m}" for m in found]
        values.append(value)

    if dt in ("predict", "fix", "translate"):
        shown = prompt_code(item.get("prompt"))
        if shown is None:
            problems.append(f"a {dt} drill's prompt needs a fenced code block")
            return problems
        if dt == "predict":
            if item.get("expect") is None:
                problems.append("a predict drill needs expect")
            found, value = attempt(item, preamble, shown, "prompt code")
            if value is NOVALUE and not found:
                problems.append("the prompt code must end in an expression")
            problems += [f"prompt code: {m}" for m in found]
            for v in values:
                if (
                    v is not NOVALUE
                    and value is not NOVALUE
                    and not same_value(v, value)
                ):
                    problems.append(
                        f"prompt code gives {value!r}, the answer says {v!r}"
                    )
        elif dt == "fix":
            found, _ = attempt(item, preamble, shown, "buggy code")
            if not found:
                problems.append(
                    "the buggy code in the prompt passes the checks: the bug is not caught"
                )
        else:
            found, value = attempt(item, preamble, shown, "original")
            problems += [f"original: {m}" for m in found]
            if " ".join(shown.split()) == " ".join(item["answer"].split()):
                problems.append("the answer is the original unchanged")
            for v in values:
                if (
                    v is not NOVALUE
                    and value is not NOVALUE
                    and not same_value(v, value)
                ):
                    problems.append(f"original gives {value!r}, the answer gives {v!r}")
    return problems


def main() -> int:
    spec = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    failed = 0
    for item in spec["items"]:
        for message in check_item(item, spec["preamble"]):
            failed += 1
            print(json.dumps({"id": item["id"], "message": message}))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
