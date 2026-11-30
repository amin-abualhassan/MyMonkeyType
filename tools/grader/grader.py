"""The one grader of MyMonkeyType (question track, S1.2 and S1.3).

Pure Python (no I/O beyond running the code it grades). Imported by the
runner workers (`tools/grader/runner.py`, behind `POST /api/answer` and
`POST /api/solve`) and by `tools/validate_snippets.py`, so what the app
accepts and what the validator proves can never disagree.

Questions arrive as plain dicts, normalised the same way by both content
parsers (`app/src/content/questions.ts`, `tools/questions.py`); keys are
camelCase. The main entry points:

- `grade(question, answer)`: the verdict for one submission;
- `prove(question)`: what the validator checks for each question type;
- `grade_solve(job)`: a solution typed from blank, run against its file's
  `test_*` functions (and its canonical problem's, for a re-solve variant);
- `check_drill_item(item, preamble)`: the Phase 2.5 drill checks.

A verdict is a dict: `ok`, `kind` (pass, syntax, exception, timeout,
wrong-value, wrong-output, check-failed, test-failed, missing, forbidden,
wrong-answer, distractor, invalid), one clear `reason`, an optional `detail`
(a trimmed traceback, the first failing test), the captured `stdout` and
`stderr` (64 KB each at most), and per-type extras (`correctOptions`,
`wrongPicked`, `whys`, `expected`).
"""

from __future__ import annotations

import ast
import builtins
import contextlib
import copy
import io
import linecache
import os
import re
import sys
import textwrap
import traceback
import types
from dataclasses import dataclass, field

NOVALUE = object()
OUTPUT_CAP = 64 * 1024
TRUNCATED = "\n… [output cut at 64 KB]"
MODULE = "__answer__"
#: the validator runs mutants under this many trace events (a mutant that
#: loops forever counts as caught); the runtime uses the server's timeout
PROOF_STEPS = 3_000_000

QUESTION_TYPES = (
    "write",
    "predict",
    "choice",
    "fill",
    "fix",
    "parsons",
    "trace",
    "pattern",
    "complexity",
)
CODE_TYPES = ("write", "fill", "fix", "parsons")

#: canonical Big-O values, grouped in rows of at most 9 (S4: keys 1-9); a
#: complexity question shows the first family holding each correct value
COMPLEXITY_FAMILIES: dict[str, list[str]] = {
    "n": [
        "O(1)",
        "O(log n)",
        "O(n)",
        "O(n log n)",
        "O(n²)",
        "O(n³)",
        "O(2ⁿ)",
        "O(n·2ⁿ)",
        "O(n!)",
    ],
    "k": [
        "O(1)",
        "O(k)",
        "O(log k)",
        "O(n)",
        "O(n + k)",
        "O(n log k)",
        "O(k log n)",
        "O(n·k)",
        "O(n log n)",
    ],
    "mn": [
        "O(1)",
        "O(m + n)",
        "O(min(m, n))",
        "O(m·n)",
        "O(m·n·k)",
        "O(m log n)",
        "O(m·n log(m·n))",
        "O(n)",
        "O(n²)",
    ],
    "graph": [
        "O(1)",
        "O(V)",
        "O(E)",
        "O(V + E)",
        "O((V + E) log V)",
        "O(E log E)",
        "O(V²)",
        "O(V·E)",
        "O(V³)",
    ],
    "len": [
        "O(1)",
        "O(L)",
        "O(n·L)",
        "O(n·L²)",
        "O(n·L log L)",
        "O(n²·L)",
        "O(n)",
        "O(n log n)",
        "O(n²)",
    ],
    "tree": [
        "O(1)",
        "O(log n)",
        "O(h)",
        "O(n)",
        "O(h + k)",
        "O(n·h)",
        "O(n log n)",
        "O(w)",
        "O(n²)",
    ],
    "misc": [
        "O(1)",
        "O(log n)",
        "O(√n)",
        "O(n)",
        "O(n log log n)",
        "O(n√n)",
        "O(n log n)",
        "O(log² n)",
        "O(n²)",
    ],
}
COMPLEXITIES: list[str] = list(
    dict.fromkeys(v for row in COMPLEXITY_FAMILIES.values() for v in row)
)


def complexity_row(value: str) -> list[str]:
    """The chips a complexity question shows for a correct value."""
    for row in COMPLEXITY_FAMILIES.values():
        if value in row:
            return list(row)
    return [value]


# ---- running code --------------------------------------------------------------


class CappedIO(io.TextIOBase):
    """A text stream that keeps the first 64 KB written to it."""

    def __init__(self, cap: int = OUTPUT_CAP) -> None:
        super().__init__()
        self.cap = cap
        self.parts: list[str] = []
        self.size = 0
        self.cut = False

    def writable(self) -> bool:
        return True

    def write(self, s: str) -> int:
        if not isinstance(s, str):
            raise TypeError(f"write() argument must be str, not {type(s).__name__}")
        if not self.cut:
            room = self.cap - self.size
            if len(s) > room:
                self.parts.append(s[:room])
                self.size = self.cap
                self.cut = True
            else:
                self.parts.append(s)
                self.size += len(s)
        return len(s)

    def raw(self) -> str:
        return "".join(self.parts)

    def getvalue(self) -> str:
        return self.raw() + (TRUNCATED if self.cut else "")


class StepLimitExceeded(BaseException):
    """Raised inside graded code that ran past its step budget (a
    BaseException, so `except Exception` in that code can't swallow it)."""


@contextlib.contextmanager
def step_limit(steps: int | None):
    """Counts trace events while the block runs; past `steps`, the code
    under it raises StepLimitExceeded (the validator's stand-in for a
    timeout, since it has no server to kill a worker)."""
    if steps is None:
        yield
        return
    count = [0]

    def tracer(frame, event, arg):  # noqa: ARG001 (the sys.settrace signature)
        count[0] += 1
        if count[0] > steps:
            raise StepLimitExceeded
        return tracer

    old = sys.gettrace()
    sys.settrace(tracer)
    try:
        yield
    finally:
        sys.settrace(old)


_MISSING = object()


def _changed(now: dict, saved: dict) -> bool:
    """A namespace changed: a name added, removed or rebound (compared by
    identity, so an object whose `__eq__` lies can't hide a change)."""
    if len(now) != len(saved):
        return True
    return any(now.get(k, _MISSING) is not v for k, v in saved.items())


@contextlib.contextmanager
def isolated():
    """Process-wide state graded code may change is put back afterwards, so
    a warm worker serves the next job clean: the recursion limit, sys.stdin /
    stdout / stderr, sys.path, the working folder, the builtins, every
    loaded module's namespace (`heapq.heappush = ...` in an answer must not
    grade the next answer), modules the job imported (dropped, so the next
    import is fresh), os.environ, the trace and profile hooks and the
    decimal context. Threads an answer starts are the runner's business: it
    retires a worker that has extra threads after a job."""
    limit = sys.getrecursionlimit()
    streams = (sys.stdin, sys.stdout, sys.stderr)
    path = list(sys.path)
    cwd = os.getcwd()
    trace, profile = sys.gettrace(), sys.getprofile()
    environ = dict(os.environ)
    modules = dict(sys.modules)
    spaces = {}
    for name, mod in modules.items():
        d = getattr(mod, "__dict__", None)
        if isinstance(d, dict):
            spaces[name] = (d, dict(d))
    decimal = sys.modules.get("decimal")
    context = decimal.getcontext().copy() if decimal else None
    sys.stdin = io.StringIO("")  # input() reads nothing (EOFError)
    try:
        yield
    finally:
        sys.settrace(trace)
        sys.setprofile(profile)
        sys.setrecursionlimit(limit)
        for name in [n for n in sys.modules if n not in modules]:
            del sys.modules[name]
        for name, mod in modules.items():
            if sys.modules.get(name) is not mod:
                sys.modules[name] = mod
        for d, saved in spaces.values():
            if _changed(d, saved):
                d.clear()
                d.update(saved)
        sys.stdin, sys.stdout, sys.stderr = streams
        sys.path[:] = path
        if dict(os.environ) != environ:
            os.environ.clear()
            os.environ.update(environ)
        if decimal and context is not None:
            decimal.setcontext(context)
        with contextlib.suppress(OSError):
            os.chdir(cwd)


def fresh_ns(name: str = MODULE) -> dict:
    """A fresh globals dict that is a real, registered module (so
    `@dataclass` and pickling find their module)."""
    mod = types.ModuleType(name)
    sys.modules[name] = mod
    return mod.__dict__


def remember_source(filename: str, source: str) -> None:
    """Lets tracebacks show the lines of code compiled from a string."""
    lines = source.splitlines(True)
    linecache.cache[filename] = (len(source), None, lines, filename)


@dataclass
class Run:
    """One run of a piece of code."""

    value: object = NOVALUE
    #: where the value came from: "expression", "assignment" or ""
    how: str = ""
    stdout: str = ""
    stdout_raw: str = ""
    stderr: str = ""
    error: BaseException | None = None
    tb: str = ""
    syntax: str | None = None
    extra: dict = field(default_factory=dict)
    #: the method a last `x.sort()`-style expression called (its value is None)
    last_method: str | None = None


def trimmed_traceback(ex: BaseException, limit: int = 3) -> str:
    """The last few frames that belong to graded code (compiled from strings
    named `<…>`), with their source lines, and the exception line."""
    frames = [
        f for f in traceback.extract_tb(ex.__traceback__) if f.filename.startswith("<")
    ]
    out: list[str] = []
    for f in frames[-limit:]:
        where = f.filename.strip("<>")
        out.append(
            f"  {where}, line {f.lineno}, in {f.name}"
            if f.name != "<module>"
            else f"  {where}, line {f.lineno}"
        )
        if f.line:
            out.append(f"    {f.line.strip()}")
    out.append("".join(traceback.format_exception_only(type(ex), ex)).strip())
    text = "\n".join(out)
    return text if len(text) <= 1500 else text[:1500] + " …"


def _last_value(tree: ast.Module) -> tuple[ast.Expression | None, str | None]:
    """(a) a last expression statement, else (b) the name a last single-name
    assignment binds."""
    if not tree.body:
        return None, None
    last = tree.body[-1]
    if isinstance(last, ast.Expr):
        tree.body.pop()
        return ast.Expression(last.value), None
    if isinstance(last, ast.Assign) and len(last.targets) == 1:
        target = last.targets[0]
        if isinstance(target, ast.Name):
            return None, target.id
    if isinstance(last, (ast.AnnAssign, ast.AugAssign)) and isinstance(
        last.target, ast.Name
    ):
        if not isinstance(last, ast.AnnAssign) or last.value is not None:
            return None, last.target.id
    return None, None


#: methods that change their object in place and return None
IN_PLACE = {
    "sort",
    "reverse",
    "append",
    "extend",
    "insert",
    "remove",
    "clear",
    "update",
    "add",
    "discard",
    "heappush",
    "heapify",
    "shuffle",
}


def _in_place_call(tree: ast.Module) -> str | None:
    last = tree.body[-1] if tree.body else None
    if isinstance(last, ast.Expr) and isinstance(last.value, ast.Call):
        f = last.value.func
        name = f.attr if isinstance(f, ast.Attribute) else getattr(f, "id", None)
        if name in IN_PLACE:
            return name
    return None


def run_code(code: str, ns: dict, filename: str = "<answer>") -> Run:
    """Runs code in ns, capturing its output; the value is (a) its last
    expression or (b) the name its last single-name assignment binds."""
    run = Run()
    try:
        tree = ast.parse(code, filename=filename)
    except SyntaxError as ex:
        run.syntax = f"line {ex.lineno}: {ex.msg}" if ex.lineno else str(ex.msg)
        return run
    remember_source(filename, code)
    run.last_method = _in_place_call(tree)
    last, name = _last_value(tree)
    out, err = CappedIO(), CappedIO()
    try:
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            exec(compile(tree, filename, "exec"), ns)  # noqa: S102 (running the answer is the point)
            if last is not None:
                run.value = eval(compile(last, filename, "eval"), ns)  # noqa: S307
                run.how = "expression"
            elif name is not None and name in ns:
                run.value = ns[name]
                run.how = "assignment"
    except BaseException as ex:  # noqa: BLE001 (any failure of graded code, exit() and KeyboardInterrupt too)
        run.error = ex
        run.tb = trimmed_traceback(ex) if not isinstance(ex, StepLimitExceeded) else ""
    run.stdout = out.getvalue()
    run.stdout_raw = out.raw()
    run.stderr = err.getvalue()
    return run


def same_value(a: object, b: object) -> bool:
    """Equal, with the same type at every level: [1, 2] is not [1.0, 2.0] or
    [True, 2], and a dict's items come in the same order (the order it
    prints in)."""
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


def short(value: object, limit: int = 300) -> str:
    text = repr(value)
    return text if len(text) <= limit else text[:limit] + " …"


def norm_stdout(text: str) -> list[str]:
    """Lines with trailing whitespace removed, trailing blank lines dropped."""
    lines = [ln.rstrip() for ln in text.replace("\r\n", "\n").split("\n")]
    while lines and lines[-1] == "":
        lines.pop()
    return lines


# ---- verdicts ------------------------------------------------------------------------


def verdict(ok: bool, kind: str, reason: str, **extra) -> dict:
    out = {"ok": ok, "kind": kind, "reason": reason}
    out.update({k: v for k, v in extra.items() if v is not None})
    return out


PASS_REASON = "Correct."


def _outputs(run: Run) -> dict:
    return {"stdout": run.stdout, "stderr": run.stderr}


def error_verdict(run: Run) -> dict:
    """A run that raised (or ran out of steps)."""
    ex = run.error
    if isinstance(ex, StepLimitExceeded):
        return verdict(False, "timeout", "Timed out (infinite loop?)", **_outputs(run))
    if isinstance(ex, RecursionError):
        reason = (
            "RecursionError: maximum recursion depth exceeded (a missing base case?)"
        )
    else:
        name = type(ex).__name__
        msg = str(ex)
        reason = f"{name}: {msg}" if msg else name
    if len(reason) > 300:
        reason = reason[:300] + " …"
    return verdict(False, "exception", reason, detail=run.tb, **_outputs(run))


# ---- techniques (requires / forbids) ---------------------------------------------------

NODE_LABELS = {
    "ListComp": "a list comprehension",
    "SetComp": "a set comprehension",
    "DictComp": "a dict comprehension",
    "GeneratorExp": "a generator expression",
    "For": "a for loop",
    "While": "a while loop",
    "Lambda": "a lambda",
    "IfExp": "a conditional expression",
    "If": "an if statement",
    "JoinedStr": "an f-string",
    "Slice": "a slice",
    "Subscript": "indexing",
    "With": "a with statement",
    "Try": "a try statement",
    "AugAssign": "an augmented assignment (+=)",
    "Starred": "star unpacking",
    "NamedExpr": "the walrus operator (:=)",
    "Yield": "yield",
    "YieldFrom": "yield from",
    "Return": "return",
    "Global": "global",
    "Nonlocal": "nonlocal",
    "ClassDef": "a class",
    "FunctionDef": "a function definition",
    "Assert": "assert",
    "Import": "an import",
    "ImportFrom": "an import",
    "Call": "a call",
    "BinOp": "an arithmetic operator",
    "Match": "a match statement",
    "Tuple": "a tuple",
    "List": "a list literal",
    "Dict": "a dict literal",
    "Set": "a set literal",
    "Add": "`+`",
    "Sub": "`-`",
    "Mult": "`*`",
    "Div": "`/`",
    "FloorDiv": "`//`",
    "Mod": "`%`",
    "Pow": "`**`",
    "LShift": "`<<`",
    "RShift": "`>>`",
    "BitAnd": "`&`",
    "BitOr": "`|`",
    "BitXor": "`^`",
    "Invert": "`~`",
    "USub": "a unary minus (`-x`)",
    "Not": "`not`",
    "And": "`and`",
    "Or": "`or`",
    "Is": "`is`",
    "IsNot": "`is not`",
    "In": "`in`",
    "NotIn": "`not in`",
    "Break": "break",
    "Continue": "continue",
}


def technique_label(token: str) -> str:
    return NODE_LABELS.get(token, f"`{token}`")


def techniques(code: str) -> set[str]:
    """Every AST node type, name, attribute (and dotted attribute chain),
    imported module or name, defined name and keyword argument (`key=`) in
    code."""
    # a method body (solve from blank, a problem's solution) is indented
    tree = ast.parse(textwrap.dedent(code))
    found: set[str] = set()
    for node in ast.walk(tree):
        found.add(type(node).__name__)
        if isinstance(node, ast.Name):
            found.add(node.id)
        elif isinstance(node, ast.Attribute):
            found.add(node.attr)
            parts = [node.attr]
            base = node.value
            while isinstance(base, ast.Attribute):
                parts.append(base.attr)
                base = base.value
            if isinstance(base, ast.Name):
                parts.append(base.id)
                found.add(".".join(reversed(parts)))
        elif isinstance(node, ast.alias):
            found.update(p for p in node.name.split("."))
            found.add(node.name)
            if node.asname:
                found.add(node.asname)
        elif isinstance(node, ast.ImportFrom) and node.module:
            found.update(node.module.split("."))
        elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            found.add(node.name)
        elif isinstance(node, ast.keyword) and node.arg:
            found.add(f"{node.arg}=")
    return found


def technique_problem(code: str, requires: list, forbids: list) -> dict | None:
    if not requires and not forbids:
        return None
    try:
        found = techniques(code)
    except SyntaxError:
        return None
    for token in requires or []:
        if token not in found:
            return verdict(
                False, "missing", f"Missing technique: use {technique_label(token)}."
            )
    for token in forbids or []:
        if token in found:
            return verdict(
                False, "forbidden", f"Not allowed here: {technique_label(token)}."
            )
    return None


# ---- tests (S1.3) ---------------------------------------------------------------------------


class _AssertRewriter(ast.NodeTransformer):
    """`assert a == b` → a call that reports both sides; other asserts
    report their source (and message)."""

    def __init__(self, source: str) -> None:
        self.source = source

    def visit_Assert(self, node: ast.Assert):
        src = ast.get_source_segment(self.source, node.test) or ast.unparse(node.test)
        msg = node.msg if node.msg is not None else ast.Constant(None)
        test = node.test
        if (
            isinstance(test, ast.Compare)
            and len(test.ops) == 1
            and isinstance(test.ops[0], (ast.Eq, ast.Is))
        ):
            name = (
                "__mmt_assert_eq"
                if isinstance(test.ops[0], ast.Eq)
                else "__mmt_assert_is"
            )
            call = ast.Call(
                func=ast.Name(name, ast.Load()),
                args=[test.left, test.comparators[0], ast.Constant(src), msg],
                keywords=[],
            )
        elif isinstance(test, ast.Compare) and len(test.ops) == 1:
            # a != b, a in b, a < b ...: report both sides
            call = ast.Call(
                func=ast.Name("__mmt_assert_cmp", ast.Load()),
                args=[
                    ast.Lambda(
                        args=ast.arguments(
                            posonlyargs=[],
                            args=[ast.arg("__l"), ast.arg("__r")],
                            kwonlyargs=[],
                            kw_defaults=[],
                            defaults=[],
                        ),
                        body=ast.Compare(
                            ast.Name("__l", ast.Load()),
                            test.ops,
                            [ast.Name("__r", ast.Load())],
                        ),
                    ),
                    test.left,
                    test.comparators[0],
                    ast.Constant(src),
                    msg,
                ],
                keywords=[],
            )
        else:
            call = ast.Call(
                func=ast.Name("__mmt_assert", ast.Load()),
                args=[test, ast.Constant(src), msg],
                keywords=[],
            )
        return ast.copy_location(ast.Expr(call), node)


def _assert_eq(left, right, src, msg=None):
    if not (left == right):
        extra = f" ({msg})" if msg else ""
        raise AssertionError(
            f"{src}: got {short(left)}, expected {short(right)}{extra}"
        )


def _assert_is(left, right, src, msg=None):
    if left is not right:
        extra = f" ({msg})" if msg else ""
        raise AssertionError(
            f"{src}: got {short(left)}, expected {short(right)}{extra}"
        )


def _assert_cmp(op, left, right, src, msg=None):
    if not op(left, right):
        extra = f" ({msg})" if msg else ""
        raise AssertionError(
            f"{src}: left side {short(left)}, right side {short(right)}{extra}"
        )


def _assert(cond, src, msg=None):
    if not cond:
        raise AssertionError(f"{msg}: {src}" if msg else f"assertion failed: {src}")


def case(fn, args, expected, **kwargs):
    """`case(f, (1, 2), 3)`: f(1, 2) must give 3 (same type at every level);
    the message names the inputs, what came back and what was expected."""
    if not isinstance(args, tuple):
        args = (args,)
    shown = ", ".join(
        [short(a, 120) for a in args]
        + [f"{k}={short(v, 120)}" for k, v in kwargs.items()]
    )
    got = fn(*copy.deepcopy(args), **copy.deepcopy(kwargs))
    if not same_value(got, expected):
        name = getattr(fn, "__name__", "f")
        raise AssertionError(
            f"{name}({shown}) → {short(got)}, expected {short(expected)}"
        )
    return True


def test_helpers() -> dict:
    return {
        "__mmt_assert_eq": _assert_eq,
        "__mmt_assert_is": _assert_is,
        "__mmt_assert_cmp": _assert_cmp,
        "__mmt_assert": _assert,
        "case": case,
    }


def compile_with_asserts(source: str, filename: str):
    tree = ast.parse(source, filename=filename)
    tree = _AssertRewriter(source).visit(tree)
    ast.fix_missing_locations(tree)
    remember_source(filename, source)
    return tree


def run_tests(tests: str, ns: dict) -> dict | None:
    """Defines the `test_*` functions in ns and calls them in order; the
    first failure as a verdict, else None."""
    ns.update(test_helpers())
    try:
        tree = compile_with_asserts(tests, "<tests>")
        names = [
            n.name
            for n in tree.body
            if isinstance(n, ast.FunctionDef) and n.name.startswith("test_")
        ]
        with contextlib.redirect_stdout(CappedIO()):
            exec(compile(tree, "<tests>", "exec"), ns)  # noqa: S102
    except BaseException as ex:  # noqa: BLE001
        if isinstance(ex, StepLimitExceeded):
            raise
        return verdict(
            False, "exception", f"the tests could not run: {type(ex).__name__}: {ex}"
        )
    for name in names:
        try:
            with contextlib.redirect_stdout(CappedIO()):
                ns[name]()
        except StepLimitExceeded:
            raise
        except AssertionError as ex:
            return verdict(
                False,
                "test-failed",
                f"{name} failed: {ex}" if str(ex) else f"{name} failed",
            )
        except BaseException as ex:  # noqa: BLE001
            run = Run(error=ex, tb=trimmed_traceback(ex))
            v = error_verdict(run)
            v["reason"] = f"{name} raised {v['reason']}"
            return v
    return None


# ---- grading code (S1.3) ---------------------------------------------------------------------


def _check_value(ns: dict, check: str, rerun) -> tuple[bool, str | None]:
    missing = object()
    before = ns.get("rerun", missing)
    if rerun is not None:
        ns["rerun"] = rerun
    try:
        remember_source("<check>", check)
        with contextlib.redirect_stdout(CappedIO()):
            ok = eval(compile(check, "<check>", "eval"), ns)  # noqa: S307
    except StepLimitExceeded:
        raise
    except BaseException as ex:  # noqa: BLE001
        return False, f"{type(ex).__name__}: {ex}"
    finally:
        if before is missing:
            ns.pop("rerun", None)
        else:
            ns["rerun"] = before
    return ok is True, None


def make_rerun(preamble: str, code: str):
    """`rerun(name=value, ...)` in a check: the same code after the preamble,
    with those names in place of the setup; its value, else its variables."""

    def rerun(**names: object) -> object:
        ns = fresh_ns()
        _exec_quiet(preamble, ns, "<preamble>")
        ns.update(names)
        run = run_code(code, ns, "<answer (rerun)>")
        if run.error is not None:
            raise run.error
        if run.syntax is not None:
            raise SyntaxError(run.syntax)
        if run.how == "expression":
            return run.value
        return types.SimpleNamespace(
            **{k: v for k, v in ns.items() if not k.startswith("__")}
        )

    return rerun


def _exec_quiet(code: str, ns: dict, filename: str) -> None:
    if not code:
        return
    remember_source(filename, code)
    with contextlib.redirect_stdout(CappedIO()), contextlib.redirect_stderr(CappedIO()):
        exec(compile(code, filename, "exec"), ns)  # noqa: S102


def judge_spec(spec: dict, run: Run, ns: dict, rerun=None) -> dict | None:
    """The spec rules after a run that didn't raise: expect, expect_stdout,
    check, tests (in that order); the first failure, else None."""
    expect = spec.get("expect")
    if expect is not None:
        want = ast.literal_eval(expect)
        value, how = run.value, run.how
        # a last `print(...)` is an expression whose value is None: what it
        # printed is the answer then (rule c)
        if how == "expression" and value is None and run.stdout_raw.strip():
            how = ""
        if how:
            if not same_value(value, want):
                reason = f"Wrong value: got {short(value)}, expected {short(want)}."
                if value is None and run.last_method and how == "expression":
                    reason += (
                        f" `{run.last_method}()` changes its object in place and returns"
                        " None: end with the object itself, or build a new one."
                    )
                return verdict(
                    False,
                    "wrong-value",
                    reason,
                    expected=repr(want),
                    **_outputs(run),
                )
        else:
            lines = norm_stdout(run.stdout_raw)
            if len(lines) == 1 and lines[0] in (str(want), repr(want)):
                pass
            elif lines:
                return verdict(
                    False,
                    "wrong-output",
                    f"Wrong value: printed {short(chr(10).join(lines))}, expected {short(want)}.",
                    expected=repr(want),
                    **_outputs(run),
                )
            else:
                return verdict(
                    False,
                    "wrong-value",
                    "No value: end with an expression, assign the result to a name, or print it.",
                    expected=repr(want),
                    **_outputs(run),
                )
    want_out = spec.get("expectStdout")
    if want_out is not None and norm_stdout(run.stdout_raw) != norm_stdout(want_out):
        return verdict(
            False,
            "wrong-output",
            "Wrong output.",
            expected=want_out,
            **_outputs(run),
        )
    check = spec.get("check")
    if check is not None:
        ok, err = _check_value(ns, check, rerun)
        if not ok:
            reason = (
                f"The check raised {err}."
                if err
                else "Not quite: the result doesn't pass the check."
            )
            return verdict(
                False, "check-failed", reason, detail=f"check: {check}", **_outputs(run)
            )
    tests = spec.get("tests")
    if tests:
        failed = run_tests(tests, ns)
        if failed is not None:
            failed.update(_outputs(run))
            return failed
    return None


def grade_code(
    q: dict,
    code: str,
    user_code: str | None = None,
    spec: dict | None = None,
    steps: int | None = None,
) -> dict:
    """Runs code after the question's preamble and setup and applies the
    spec (S1.3), then `requires` / `forbids` over the user's own code."""
    spec = q if spec is None else spec
    user_code = code if user_code is None else user_code
    with isolated(), step_limit(steps):
        ns = fresh_ns()
        try:
            _exec_quiet(q.get("preamble") or "", ns, "<preamble>")
            _exec_quiet(q.get("setup") or "", ns, "<setup>")
        except StepLimitExceeded:
            return verdict(False, "timeout", "Timed out (infinite loop?)")
        except BaseException as ex:  # noqa: BLE001
            return verdict(
                False,
                "invalid",
                f"the question's setup raised {type(ex).__name__}: {ex}",
            )
        run = run_code(code, ns)
        if run.syntax is not None:
            return verdict(
                False, "syntax", f"SyntaxError, {run.syntax}", **_outputs(run)
            )
        if run.error is not None:
            return error_verdict(run)
        try:
            bad = judge_spec(spec, run, ns, make_rerun(q.get("preamble") or "", code))
        except StepLimitExceeded:
            return verdict(
                False, "timeout", "Timed out (infinite loop?)", **_outputs(run)
            )
        if bad is not None:
            return bad
    tech = technique_problem(user_code, q.get("requires") or [], q.get("forbids") or [])
    if tech is not None:
        tech.update(_outputs(run))
        return tech
    return verdict(True, "pass", PASS_REASON, **_outputs(run))


# ---- the question types (S2.2) ------------------------------------------------------------

BLANK = re.compile(r"\{\{(.*?)\}\}")
HERE = re.compile(r"^([ \t]*)# @here[ \t]*$", re.MULTILINE)


def template_parts(template: str) -> tuple[list[str], list[str]]:
    """A fill template's locked text around the blanks, and the blanks'
    standard fillers: len(texts) == len(fillers) + 1."""
    texts: list[str] = []
    fillers: list[str] = []
    pos = 0
    for m in BLANK.finditer(template):
        texts.append(template[pos : m.start()])
        fillers.append(m.group(1))
        pos = m.end()
    texts.append(template[pos:])
    return texts, fillers


def fill_template(template: str, fillers: list[str]) -> str:
    texts, _ = template_parts(template)
    out = [texts[0]]
    for f, t in zip(fillers, texts[1:]):
        out.append(f)
        out.append(t)
    return "".join(out)


def parsons_lines(q: dict) -> list[dict]:
    """The lines a parsons question shows, in canonical order: the answer's
    lines ({code, indent, distractor: False}), then the distractors."""
    out = []
    for line in (q.get("answer") or "").split("\n"):
        if not line.strip():
            continue
        stripped = line.lstrip(" ")
        out.append(
            {
                "code": stripped,
                "indent": (len(line) - len(stripped)) // 4,
                "distractor": False,
            }
        )
    for d in q.get("distractors") or []:
        out.append(
            {
                "code": d["code"].strip(),
                "indent": 0,
                "distractor": True,
                "why": d.get("why"),
            }
        )
    return out


MAX_INDENT = 12


def _indent_ok(v: object) -> bool:
    return isinstance(v, int) and not isinstance(v, bool) and 0 <= v <= MAX_INDENT


def assemble(lines: list[dict], placed: list[dict], given: bool) -> str:
    rows = []
    for p in placed:
        line = lines[p["i"]]
        indent = line["indent"] if given else int(p.get("indent", 0))
        rows.append("    " * max(0, indent) + line["code"])
    return "\n".join(rows) + "\n"


class _Here(BaseException):
    pass


def trace_value(q: dict, steps: int | None = None) -> tuple[object, str | None]:
    """The value of `ask` the n-th time execution reaches the `# @here`
    line: (value, problem)."""
    code = q.get("code") or ""
    marks = list(HERE.finditer(code))
    if len(marks) != 1:
        return (
            NOVALUE,
            f"the code needs exactly one `# @here` line (found {len(marks)})",
        )
    m = marks[0]
    instrumented = code[: m.start()] + f"{m.group(1)}__mmt_here__()" + code[m.end() :]
    hit = int(q.get("hit") or 1)
    ask = q.get("ask") or ""
    state: dict = {"count": 0, "value": NOVALUE, "error": None}

    def here() -> None:
        state["count"] += 1
        if state["count"] == hit:
            frame = sys._getframe(1)
            try:
                state["value"] = eval(ask, frame.f_globals, dict(frame.f_locals))  # noqa: S307
            except Exception as ex:  # noqa: BLE001
                state["error"] = f"`{ask}` raised {type(ex).__name__}: {ex}"
            raise _Here

    with isolated(), step_limit(steps):
        ns = fresh_ns()
        try:
            _exec_quiet(q.get("preamble") or "", ns, "<preamble>")
            _exec_quiet(q.get("setup") or "", ns, "<setup>")
        except BaseException as ex:  # noqa: BLE001
            return NOVALUE, f"setup raised {type(ex).__name__}: {ex}"
        ns["__mmt_here__"] = here
        try:
            _exec_quiet(instrumented, ns, "<code>")
        except _Here:
            pass
        except BaseException as ex:  # noqa: BLE001
            return NOVALUE, f"the code raised {type(ex).__name__}: {ex}"
    if state["error"]:
        return NOVALUE, state["error"]
    if state["value"] is NOVALUE:
        return (
            NOVALUE,
            f"execution reached `# @here` {state['count']} time(s), not {hit}",
        )
    return state["value"], None


def predict_outcome(
    q: dict, steps: int | None = None
) -> tuple[str, object, str | None]:
    """Running a predict question's code: ("value", v) / ("stdout", text) /
    ("exception", name), and a problem when it can't be worked out."""
    kind = q.get("answerKind") or "value"
    with isolated(), step_limit(steps):
        ns = fresh_ns()
        try:
            _exec_quiet(q.get("preamble") or "", ns, "<preamble>")
            _exec_quiet(q.get("setup") or "", ns, "<setup>")
        except BaseException as ex:  # noqa: BLE001
            return kind, NOVALUE, f"setup raised {type(ex).__name__}: {ex}"
        run = run_code(q.get("code") or "", ns, "<code>")
    if run.syntax is not None:
        return kind, NOVALUE, f"the code doesn't compile: {run.syntax}"
    if kind == "exception":
        if run.error is None:
            return kind, NOVALUE, "the code raises no exception"
        return kind, type(run.error).__name__, None
    if run.error is not None:
        return kind, NOVALUE, f"the code raised {type(run.error).__name__}: {run.error}"
    if kind == "stdout":
        return kind, run.stdout_raw, None
    if run.how != "expression":
        return kind, NOVALUE, "the code must end in an expression"
    return kind, run.value, None


def literal(text: str) -> tuple[object, str | None]:
    try:
        return ast.literal_eval(text.strip()), None
    except (ValueError, SyntaxError, TypeError, MemoryError, RecursionError):
        return NOVALUE, "not a Python literal"


def exception_name(text: str) -> str:
    name = text.strip().split(":")[0].strip()
    return name.rsplit(".", 1)[-1]


def _picks(answer) -> list[int] | None:
    if isinstance(answer, int) and not isinstance(answer, bool):
        return [answer]
    if isinstance(answer, list) and all(
        isinstance(x, int) and not isinstance(x, bool) for x in answer
    ):
        return sorted(set(answer))
    return None


def grade_choice(q: dict, answer, options: list[dict]) -> dict:
    picks = _picks(answer)
    if picks is None or any(p < 0 or p >= len(options) for p in picks):
        return verdict(False, "invalid", "Pick an option.")
    correct = [i for i, o in enumerate(options) if o.get("correct")]
    wrong = [p for p in picks if p not in correct]
    whys = {str(i): options[i]["why"] for i in wrong if options[i].get("why")}
    extra = {"correctOptions": correct, "wrongPicked": wrong, "whys": whys}
    multi = bool(q.get("multi"))
    if not picks:
        return verdict(False, "wrong-answer", "Nothing picked.", **extra)
    if not multi and len(picks) != 1:
        return verdict(False, "invalid", "Pick one option.", **extra)
    if multi:
        if set(picks) == set(correct):
            return verdict(True, "pass", PASS_REASON, **extra)
        missed = [i for i in correct if i not in picks]
        bits = []
        if wrong:
            bits.append(f"{len(wrong)} wrong pick(s)")
        if missed:
            bits.append(f"{len(missed)} correct option(s) missed")
        return verdict(
            False, "wrong-answer", "Not quite: " + ", ".join(bits) + ".", **extra
        )
    if picks[0] in correct:
        return verdict(True, "pass", PASS_REASON, **extra)
    why = options[picks[0]].get("why")
    return verdict(False, "wrong-answer", why or "That's not it.", **extra)


def grade(q: dict, answer, steps: int | None = None) -> dict:
    """The verdict for one submission of `answer` to question `q`."""
    t = q.get("type")
    if t in ("write", "fix"):
        if not isinstance(answer, str):
            return verdict(False, "invalid", "The answer must be code.")
        if not answer.strip():
            return verdict(False, "invalid", "Nothing to run yet.")
        return grade_code(q, answer, steps=steps)
    if t == "fill":
        _, standard = template_parts(q["template"])
        if (
            not isinstance(answer, list)
            or len(answer) != len(standard)
            or not all(isinstance(a, str) for a in answer)
        ):
            return verdict(False, "invalid", f"Fill in all {len(standard)} blank(s).")
        blanks = q.get("blanks") or [{} for _ in standard]
        for i, (given, opts) in enumerate(zip(answer, blanks)):
            if opts.get("exact") and given.strip() != standard[i].strip():
                return verdict(
                    False, "wrong-answer", f"Blank {i + 1} isn't right.", blank=i
                )
        code = fill_template(q["template"], answer)
        result = grade_code(q, code, user_code="\n".join(answer), steps=steps)
        if not result["ok"]:
            return result
        # a blank's requires / forbids are checked after the value (S2.1)
        for i, (given, opts) in enumerate(zip(answer, blanks)):
            tech = technique_problem(
                given, opts.get("requires") or [], opts.get("forbids") or []
            )
            if tech is not None and given.strip():
                tech["reason"] = f"Blank {i + 1}: {tech['reason']}"
                tech["blank"] = i
                return tech
        return result
    if t == "parsons":
        lines = parsons_lines(q)
        placed = answer.get("lines") if isinstance(answer, dict) else None
        if not isinstance(placed, list) or not all(
            isinstance(p, dict)
            and isinstance(p.get("i"), int)
            and 0 <= p["i"] < len(lines)
            for p in placed
        ):
            return verdict(False, "invalid", "Arrange the lines first.")
        if q.get("indent", "given") != "given" and not all(
            _indent_ok(p.get("indent", 0)) for p in placed
        ):
            return verdict(
                False, "invalid", f"Indent each line 0 to {MAX_INDENT} levels."
            )
        if len({p["i"] for p in placed}) != len(placed):
            return verdict(False, "invalid", "A line is used twice.")
        for p in placed:
            line = lines[p["i"]]
            if line["distractor"]:
                return verdict(
                    False,
                    "distractor",
                    f"`{line['code']}` doesn't belong: {line.get('why') or 'leave it out.'}",
                    wrongPicked=[p["i"]],
                )
        if not placed:
            return verdict(False, "invalid", "Arrange the lines first.")
        code = assemble(lines, placed, q.get("indent", "given") == "given")
        return grade_code(q, code, steps=steps)
    if t == "predict":
        if not isinstance(answer, str) or not answer.strip():
            return verdict(False, "invalid", "Type your answer.")
        kind, actual, problem = predict_outcome(q, steps)
        if problem:
            return verdict(
                False, "invalid", f"the question's code can't be run: {problem}"
            )
        if kind == "exception":
            ok = exception_name(answer) == actual
            return verdict(
                ok,
                "pass" if ok else "wrong-answer",
                PASS_REASON if ok else f"It raises {actual}.",
                expected=actual,
            )
        if kind == "stdout":
            ok = norm_stdout(answer) == norm_stdout(actual)
            return verdict(
                ok,
                "pass" if ok else "wrong-output",
                PASS_REASON if ok else "That's not what it prints.",
                expected=actual,
            )
        given, bad = literal(answer)
        if bad:
            return verdict(
                False,
                "wrong-answer",
                "Write the value as Python shows it (strings in quotes).",
                expected=repr(actual),
            )
        ok = same_value(given, actual)
        return verdict(
            ok,
            "pass" if ok else "wrong-value",
            PASS_REASON if ok else f"It gives {short(actual)}.",
            expected=repr(actual),
        )
    if t == "trace":
        if not isinstance(answer, str) or not answer.strip():
            return verdict(False, "invalid", "Type your answer.")
        actual, problem = trace_value(q, steps)
        if problem:
            return verdict(
                False, "invalid", f"the question's code can't be traced: {problem}"
            )
        given, bad = literal(answer)
        if bad:
            return verdict(
                False,
                "wrong-answer",
                "Write the value as Python shows it (strings in quotes).",
                expected=repr(actual),
            )
        ok = same_value(given, actual)
        return verdict(
            ok,
            "pass" if ok else "wrong-value",
            PASS_REASON if ok else f"It is {short(actual)} there.",
            expected=repr(actual),
        )
    if t == "choice":
        return grade_choice(q, answer, q.get("options") or [])
    if t == "pattern":
        return grade_choice(q, answer, q.get("options") or [])
    if t == "complexity":
        if not isinstance(answer, dict):
            return verdict(False, "invalid", "Pick a time and a space complexity.")
        time_ok = answer.get("time") == q.get("time")
        space_ok = answer.get("space") == q.get("space")
        if answer.get("time") is None or answer.get("space") is None:
            return verdict(False, "invalid", "Pick a time and a space complexity.")
        if time_ok and space_ok:
            return verdict(True, "pass", PASS_REASON, time=True, space=True)
        bits = []
        if not time_ok:
            bits.append(f"time is {q.get('time')}")
        if not space_ok:
            bits.append(f"space is {q.get('space')}")
        return verdict(
            False,
            "wrong-answer",
            "Not quite: " + " and ".join(bits) + ".",
            time=time_ok,
            space=space_ok,
        )
    return verdict(False, "invalid", f"unknown question type {t!r}")


def _same_code(a: str, b: str) -> bool:
    try:
        return ast.dump(ast.parse(a)) == ast.dump(ast.parse(b))
    except SyntaxError:
        return " ".join(a.split()) == " ".join(b.split())


def matched_standard(q: dict, answer) -> bool | None:
    """Is a code answer the standard one (ignoring formatting)? None for the
    types that have no code answer (S2.3: "your version differs")."""
    t = q.get("type")
    if t in ("write", "fix"):
        return isinstance(answer, str) and _same_code(answer, q.get("answer") or "")
    if t == "fill":
        _, standard = template_parts(q["template"])
        return (
            isinstance(answer, list)
            and len(answer) == len(standard)
            and all(
                isinstance(a, str) and _same_code(a.strip(), s.strip())
                for a, s in zip(answer, standard)
            )
        )
    if t == "parsons":
        lines = parsons_lines(q)
        placed = answer.get("lines") if isinstance(answer, dict) else None
        if not isinstance(placed, list) or not all(isinstance(p, dict) for p in placed):
            return False
        n = sum(1 for ln in lines if not ln["distractor"])
        given = q.get("indent", "given") == "given"
        return [p.get("i") for p in placed] == list(range(n)) and (
            given or all(p.get("indent", -1) == lines[p["i"]]["indent"] for p in placed)
        )
    return None


# ---- proofs (S2.2, the validator's column) --------------------------------------------------


def option_run(q: dict, option: dict, steps: int | None) -> dict:
    """A choice option's code against the question's `verify` spec, on a
    fresh setup."""
    spec = dict(q.get("verify") or {})
    return grade_code(q, option["code"], spec=spec, steps=steps)


def first_killed_mutant(q: dict, code: str, run_one) -> tuple[int, int]:
    """(mutants tried, the 1-based index of the first one caught or 0)."""
    from mutants import mutants  # local: the runner doesn't need it

    ms = mutants(code)
    for i, (_, text) in enumerate(ms, 1):
        if not run_one(text)["ok"]:
            return len(ms), i
    return len(ms), 0


def prove(q: dict, steps: int = PROOF_STEPS) -> list[str]:
    """What the validator proves for one question (S2.2, last column)."""
    t = q.get("type")
    problems: list[str] = []

    def must_pass(v: dict, what: str) -> None:
        if not v["ok"]:
            detail = f" ({v['detail']})" if v.get("detail") else ""
            problems.append(f"{what} fails: {v['reason']}{detail}")

    if t == "write":
        must_pass(grade_code(q, q["answer"], steps=steps), "the standard answer")
        if not problems:
            tried, killed = first_killed_mutant(
                q, q["answer"], lambda c: grade_code(q, c, steps=steps)
            )
            if tried == 0:
                problems.append("no automatic mutant of the answer could be made")
            elif not killed:
                problems.append(
                    f"none of the {tried} automatic mutant(s) of the answer fails: the spec is too weak"
                )
    elif t == "fix":
        must_pass(grade_code(q, q["answer"], steps=steps), "the standard answer")
        if grade_code(q, q["buggy"], steps=steps)["ok"]:
            problems.append("the buggy code passes the spec: the bug is not caught")
    elif t == "fill":
        _, standard = template_parts(q["template"])
        must_pass(grade(q, standard, steps), "the standard fillers")
        for i in range(len(standard)):
            for bad in ("", "None"):
                trial = list(standard)
                trial[i] = bad
                v = grade(q, trial, steps)
                if v["ok"]:
                    problems.append(
                        f"blank {i + 1} filled with {bad or 'nothing'!r} still passes"
                    )
    elif t == "parsons":
        lines = parsons_lines(q)
        n = sum(1 for ln in lines if not ln["distractor"])
        placed = [{"i": i, "indent": lines[i]["indent"]} for i in range(n)]
        must_pass(grade(q, {"lines": placed}, steps), "the standard order")
        answer_lines = {ln["code"] for ln in lines if not ln["distractor"]}
        for j in range(n, len(lines)):
            if lines[j]["code"] in answer_lines:
                problems.append(
                    f"distractor `{lines[j]['code']}` is also a line of the answer"
                )
            v = grade(q, {"lines": [*placed, {"i": j, "indent": 0}]}, steps)
            if v["ok"]:
                problems.append(
                    f"including distractor `{lines[j]['code']}` still passes"
                )
    elif t == "predict":
        kind, actual, problem = predict_outcome(q, steps)
        if problem:
            problems.append(problem)
        elif kind == "value":
            want, bad = literal(q["answer"])
            if bad:
                problems.append(f"answer {q['answer']!r} is not a Python literal")
            elif not same_value(want, actual):
                problems.append(
                    f"the code gives {short(actual)}, the answer says {short(want)}"
                )
        elif kind == "stdout":
            if norm_stdout(actual) != norm_stdout(q["answer"]):
                problems.append(
                    f"the code prints {actual!r}, the answer says {q['answer']!r}"
                )
        elif exception_name(q["answer"]) != actual:
            problems.append(f"the code raises {actual}, the answer says {q['answer']}")
    elif t == "trace":
        actual, problem = trace_value(q, steps)
        if problem:
            problems.append(problem)
        else:
            want, bad = literal(q["answer"])
            if bad:
                problems.append(f"answer {q['answer']!r} is not a Python literal")
            elif not same_value(want, actual):
                problems.append(
                    f"the traced value is {short(actual)}, the answer says {short(want)}"
                )
    elif t == "choice":
        if q.get("verify"):
            options = q.get("options") or []
            if not any(o.get("code") for o in options):
                problems.append("verify needs code options")
            for i, o in enumerate(options):
                if not o.get("code"):
                    continue
                ok = option_run(q, o, steps)["ok"]
                if ok and not o.get("correct"):
                    problems.append(
                        f"option {i + 1} is marked wrong but satisfies verify"
                    )
                elif not ok and o.get("correct"):
                    problems.append(
                        f"option {i + 1} is marked correct but fails verify"
                    )
    # pattern and complexity are answer keys, checked by the parsers
    return problems


# ---- solve from blank (S5) ------------------------------------------------------------------

MARK = re.compile(r"^[ \t]*# @(prefill-start|prefill-end|type-start|type-end)[ \t]*$")


def splice(source: str, editor_text: str) -> str:
    """The snippet file with its prefill and typed region replaced by what
    the editor holds (prefill + your body), at the region's indentation."""
    lines = source.split("\n")
    marks = {}
    for i, ln in enumerate(lines):
        m = MARK.match(ln)
        if m and m.group(1) not in marks:
            marks[m.group(1)] = i
    if "type-start" not in marks or "type-end" not in marks:
        raise ValueError("the snippet has no typed region")
    start = marks.get("prefill-start", marks["type-start"])
    end = marks["type-end"]
    body = [ln for ln in lines[start + 1 : end] if ln.strip() and not MARK.match(ln)]
    base = min((len(ln) - len(ln.lstrip(" ")) for ln in body), default=0)
    pad = " " * base
    new = [pad + ln if ln.strip() else "" for ln in editor_text.split("\n")]
    return "\n".join(lines[:start] + new + lines[end + 1 :])


def _module_tests(source: str, filename: str, ns: dict) -> list[str]:
    tree = compile_with_asserts(source, filename)
    ns.update(test_helpers())
    with contextlib.redirect_stdout(CappedIO()), contextlib.redirect_stderr(CappedIO()):
        exec(compile(tree, filename, "exec"), ns)  # noqa: S102
    return [
        n.name
        for n in tree.body
        if isinstance(n, ast.FunctionDef) and n.name.startswith("test_")
    ]


def _call_tests(ns: dict, names: list[str], label: str) -> dict | None:
    for name in names:
        try:
            with (
                contextlib.redirect_stdout(CappedIO()),
                contextlib.redirect_stderr(CappedIO()),
            ):
                ns[name]()
        except StepLimitExceeded:
            raise
        except AssertionError as ex:
            return verdict(
                False,
                "test-failed",
                f"{label}{name} failed: {ex}" if str(ex) else f"{label}{name} failed",
            )
        except BaseException as ex:  # noqa: BLE001
            v = error_verdict(Run(error=ex, tb=trimmed_traceback(ex)))
            v["reason"] = f"{label}{name} raised {v['reason']}"
            return v
    return None


def grade_solve(job: dict, steps: int | None = None) -> dict:
    """S5: `source` (the snippet file), `editor` (prefill + your body),
    `body` (your body only, for requires / forbids), optional `canonical`
    (the canonical problem's file, for a re-solve variant), `requires`,
    `forbids`."""
    body = job.get("body") or ""
    if not body.strip():
        return verdict(False, "invalid", "Nothing to run yet.")
    try:
        spliced = splice(job["source"], job["editor"])
    except ValueError as ex:
        return verdict(False, "invalid", str(ex))
    try:
        ast.parse(job["editor"])
    except SyntaxError as ex:
        return verdict(False, "syntax", f"SyntaxError, line {ex.lineno}: {ex.msg}")
    with isolated(), step_limit(steps):
        try:
            ns = fresh_ns()
            ns["__name__"] = "snippet_under_test"
            try:
                names = _module_tests(spliced, "<solution>", ns)
            except StepLimitExceeded:
                raise
            except SyntaxError as ex:
                return verdict(
                    False, "syntax", f"SyntaxError, line {ex.lineno}: {ex.msg}"
                )
            except BaseException as ex:  # noqa: BLE001
                return error_verdict(Run(error=ex, tb=trimmed_traceback(ex)))
            failed = _call_tests(ns, names, "")
            if failed is not None:
                return failed
            canonical = job.get("canonical")
            if canonical:
                g = fresh_ns("__canonical__")
                g["__name__"] = "snippet_under_test"
                cnames = _module_tests(canonical, "<canonical>", g)
                vtree = ast.parse(spliced)
                for n in vtree.body:
                    if isinstance(
                        n, (ast.ClassDef, ast.FunctionDef)
                    ) and not n.name.startswith(("test_", "brute")):
                        if n.name in g and n.name in ns:
                            g[n.name] = ns[n.name]
                failed = _call_tests(g, cnames, "canonical ")
                if failed is not None:
                    return failed
        except StepLimitExceeded:
            return verdict(False, "timeout", "Timed out (infinite loop?)")
    tech = technique_problem(body, job.get("requires") or [], job.get("forbids") or [])
    if tech is not None:
        return tech
    return verdict(True, "pass", "All tests pass.")


# ---- Phase 2.5 drill checks (tools/drill_runner.py, kept rule for rule) --------------------

FENCE = re.compile(r"```[A-Za-z0-9_+-]*[ \t]*\n(.*?)\n[ \t]*```", re.DOTALL)


def prompt_code(prompt: str | None) -> str | None:
    """The first fenced code block of a prompt (dedented), or None."""
    m = FENCE.search(prompt or "")
    return textwrap.dedent(m.group(1)) if m else None


def drill_run(code: str, ns: dict, name: str) -> tuple[object, str]:
    """exec code in ns; the value of its last statement if that is an
    expression (else NOVALUE), and everything it printed."""
    tree = ast.parse(code, filename=name)
    last = None
    if tree.body and isinstance(tree.body[-1], ast.Expr):
        last = ast.Expression(tree.body.pop().value)
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec(compile(tree, name, "exec"), ns)  # noqa: S102
        value = eval(compile(last, name, "eval"), ns) if last is not None else NOVALUE  # noqa: S307
    return value, buf.getvalue()


@contextlib.contextmanager
def drill_isolated():
    limit = sys.getrecursionlimit()
    stdin = sys.stdin
    try:
        yield
    finally:
        sys.setrecursionlimit(limit)
        sys.stdin = stdin


def drill_fresh(preamble: str, setup: str) -> dict:
    ns = fresh_ns("__drill__")
    with contextlib.redirect_stdout(io.StringIO()):
        exec(compile(preamble, "<preamble>", "exec"), ns)  # noqa: S102
        if setup:
            exec(compile(setup, "<setup>", "exec"), ns)  # noqa: S102
    return ns


def drill_rerunner(preamble: str, code: str, name: str):
    def rerun(**names: object) -> object:
        with drill_isolated():
            ns = drill_fresh(preamble, "")
            ns.update(names)
            value, _ = drill_run(code, ns, f"{name} (rerun)")
        if value is not NOVALUE:
            return value
        return types.SimpleNamespace(
            **{k: v for k, v in ns.items() if not k.startswith("__")}
        )

    return rerun


def drill_judge(
    item: dict, value: object, out: str, ns: dict, rerun: object = None
) -> list[str]:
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
        missing = object()
        before = ns.get("rerun", missing)
        if rerun is not None:
            ns["rerun"] = rerun
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                ok = eval(compile(check, "<check>", "eval"), ns)  # noqa: S307
        except Exception as ex:  # noqa: BLE001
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


def drill_attempt(item: dict, preamble: str, code: str, name: str):
    """Runs code after preamble + setup: (problems, value)."""
    with drill_isolated():
        try:
            ns = drill_fresh(preamble, item.get("setup", ""))
        except Exception as ex:  # noqa: BLE001
            return [f"preamble or setup raised {type(ex).__name__}: {ex}"], NOVALUE
        try:
            value, out = drill_run(code, ns, name)
        except Exception as ex:  # noqa: BLE001
            return [f"{name} raised {type(ex).__name__}: {ex}"], NOVALUE
        rerun = drill_rerunner(preamble, code, name)
        return drill_judge(item, value, out, ns, rerun), value


def check_drill_item(item: dict, preamble: str) -> list[str]:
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
        found, value = drill_attempt(item, preamble, code, name)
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
            found, value = drill_attempt(item, preamble, shown, "prompt code")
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
            found, _ = drill_attempt(item, preamble, shown, "buggy code")
            if not found:
                problems.append(
                    "the buggy code in the prompt passes the checks: the bug is not caught"
                )
        else:
            found, value = drill_attempt(item, preamble, shown, "original")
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
