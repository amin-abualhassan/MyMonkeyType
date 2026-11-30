"""Automatic mutants of a piece of Python code (question track, S2.2 / S8).

A mutant changes one thing: a number off by one, a comparison or arithmetic
operator swapped, a slice step flipped, a method swapped for a look-alike, a
string changed (an empty one made a space), a `not`, a minus or a star
dropped, a bare `while cur:` / `if x:` condition negated, a call's last
positional argument dropped (`print(i, x)`), or the last statement dropped.
When code has none of these, the fallback is its last value replaced by
None (`total = sum(xs)`, `return args, kwargs`), else a decorator dropped
(`@dataclass`). The
validator proves that a write question's spec catches at least one of them,
`e2e:questions` submits one through `/api/answer`, and the mutation spot-checks
(`tools/mutation_check_questions.py`, `tools/drill_mutation_check.py`) report
the ones that survive.
"""

from __future__ import annotations

import ast

METHOD_SWAPS = {
    "append": "extend",
    "pop": "popleft",
    "popleft": "pop",
    "appendleft": "append",
    "sort": "reverse",
    "sorted": "reversed",
    "min": "max",
    "max": "min",
    "lower": "upper",
    "upper": "lower",
    "strip": "lstrip",
    "split": "rsplit",
    "find": "rfind",
    "index": "count",
    "keys": "values",
    "values": "keys",
    "add": "discard",
    "get": "pop",
    "any": "all",
    "all": "any",
    "bisect_left": "bisect_right",
    "bisect_right": "bisect_left",
    "heappush": "heappushpop",
    "isalnum": "isalpha",
    "isdigit": "isalnum",
    "most_common": "elements",
}

OP_SWAPS = {
    ast.Lt: ast.LtE,
    ast.LtE: ast.Lt,
    ast.Gt: ast.GtE,
    ast.GtE: ast.Gt,
    ast.Eq: ast.NotEq,
    ast.NotEq: ast.Eq,
    ast.Add: ast.Sub,
    ast.Sub: ast.Add,
    ast.FloorDiv: ast.Div,
    ast.Mod: ast.FloorDiv,
    ast.Mult: ast.Add,
    ast.And: ast.Or,
    ast.Or: ast.And,
    ast.BitAnd: ast.BitOr,
    ast.BitOr: ast.BitAnd,
    ast.BitXor: ast.BitOr,
    ast.LShift: ast.RShift,
    ast.RShift: ast.LShift,
    ast.In: ast.NotIn,
    ast.NotIn: ast.In,
    ast.Is: ast.IsNot,
    ast.IsNot: ast.Is,
}


class Mutator(ast.NodeTransformer):
    """Applies the k-th possible mutation of a tree (counting as it walks)."""

    def __init__(self, target: int) -> None:
        self.target = target
        self.seen = 0
        self.done = ""

    def hit(self, what: str) -> bool:
        k = self.seen
        self.seen += 1
        if k == self.target:
            self.done = what
            return True
        return False

    def visit_Constant(self, node: ast.Constant):
        if isinstance(node.value, bool):
            if self.hit(f"{node.value} -> {not node.value}"):
                return ast.copy_location(ast.Constant(not node.value), node)
        elif isinstance(node.value, int):
            if self.hit(f"{node.value} -> {node.value + 1}"):
                return ast.copy_location(ast.Constant(node.value + 1), node)
        elif isinstance(node.value, str) and node.value:
            if self.hit(f"{node.value!r} changed"):
                return ast.copy_location(ast.Constant(node.value + "x"), node)
        elif node.value == "" and self.hit("'' -> ' '"):
            return ast.copy_location(ast.Constant(" "), node)
        return node

    def _negate_bare_test(self, node: ast.If | ast.While):
        # `while cur:` / `if node.left:` (a bare name or attribute as the test)
        if isinstance(node.test, (ast.Name, ast.Attribute)) and self.hit(
            "condition negated"
        ):
            node.test = ast.UnaryOp(ast.Not(), node.test)

    def visit_If(self, node: ast.If):
        self.generic_visit(node)
        self._negate_bare_test(node)
        return node

    def visit_While(self, node: ast.While):
        self.generic_visit(node)
        self._negate_bare_test(node)
        return node

    def visit_Starred(self, node: ast.Starred):
        self.generic_visit(node)
        if self.hit("drop a star"):
            return node.value
        return node

    def visit_Call(self, node: ast.Call):
        self.generic_visit(node)
        if (
            len(node.args) >= 2
            and not any(isinstance(a, ast.Starred) for a in node.args)
            and self.hit("last argument dropped")
        ):
            node.args = node.args[:-1]
        return node

    def visit_UnaryOp(self, node: ast.UnaryOp):
        self.generic_visit(node)
        if isinstance(node.op, ast.USub) and self.hit("drop a minus"):
            return node.operand
        if isinstance(node.op, ast.Not) and self.hit("drop a not"):
            return node.operand
        return node

    def visit_BinOp(self, node: ast.BinOp):
        self.generic_visit(node)
        swap = OP_SWAPS.get(type(node.op))
        if swap and self.hit(f"{type(node.op).__name__} -> {swap.__name__}"):
            node.op = swap()
        return node

    def visit_BoolOp(self, node: ast.BoolOp):
        self.generic_visit(node)
        swap = OP_SWAPS.get(type(node.op))
        if swap and self.hit(f"{type(node.op).__name__} -> {swap.__name__}"):
            node.op = swap()
        return node

    def visit_Compare(self, node: ast.Compare):
        self.generic_visit(node)
        for i, op in enumerate(node.ops):
            swap = OP_SWAPS.get(type(op))
            if swap and self.hit(f"{type(op).__name__} -> {swap.__name__}"):
                node.ops[i] = swap()
        return node

    def visit_Attribute(self, node: ast.Attribute):
        self.generic_visit(node)
        swap = METHOD_SWAPS.get(node.attr)
        if swap and self.hit(f".{node.attr} -> .{swap}"):
            node.attr = swap
        return node

    def visit_Name(self, node: ast.Name):
        swap = METHOD_SWAPS.get(node.id)
        if swap and isinstance(node.ctx, ast.Load) and self.hit(f"{node.id} -> {swap}"):
            node.id = swap
        return node

    def visit_Slice(self, node: ast.Slice):
        self.generic_visit(node)
        if node.step is None and node.lower is None and node.upper is None:
            return node
        if self.hit("slice step flipped / bound dropped"):
            if node.step is not None:
                node.step = None
            elif node.upper is not None:
                node.upper = None
            else:
                node.lower = None
        return node


def mutants(code: str, fallback: bool = True) -> list[tuple[str, str]]:
    """Every single-site mutant of code, plus dropping its last statement;
    when there is none, the fallback (see the module docstring)."""
    try:
        tree = ast.parse(code)
    except SyntaxError:
        return []
    counter = Mutator(-1)
    counter.visit(ast.parse(code))
    out: list[tuple[str, str]] = []
    base = ast.unparse(tree)
    for k in range(counter.seen):
        m = Mutator(k)
        t = m.visit(ast.parse(code))
        ast.fix_missing_locations(t)
        try:
            text = ast.unparse(t)
        except Exception:  # noqa: BLE001 (an unparsable mutant is skipped)
            continue
        if text != base:
            out.append((m.done, text))
    if len(tree.body) > 1:
        out.append(("last statement dropped", ast.unparse(tree.body[:-1])))
    if not out and fallback and tree.body:
        out.extend(_fallback(code, base))
    return out


def _fallback(code: str, base: str) -> list[tuple[str, str]]:
    t = ast.parse(code)
    last = t.body[-1]
    if isinstance(
        last, (ast.Assign, ast.AnnAssign, ast.AugAssign, ast.Expr, ast.Return)
    ):
        last.value = ast.Constant(None)
        text = ast.unparse(t)
        if text != base:
            return [("value replaced by None", text)]
    # the last `return <value>` (in source order) of a function
    t = ast.parse(code)
    returns = [
        n for n in ast.walk(t) if isinstance(n, ast.Return) and n.value is not None
    ]
    if returns:
        r = max(returns, key=lambda n: (n.lineno, n.col_offset))
        r.value = ast.Constant(None)
        return [("return value replaced by None", ast.unparse(t))]
    t = ast.parse(code)
    for node in ast.walk(t):
        if isinstance(node, (ast.FunctionDef, ast.ClassDef)) and node.decorator_list:
            node.decorator_list = node.decorator_list[1:]
            return [("decorator dropped", ast.unparse(t))]
    return []
