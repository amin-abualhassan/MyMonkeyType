"""Automatic mutants of a piece of Python code (question track, S2.2 / S8).

A mutant changes one thing: a number off by one, a comparison or arithmetic
operator swapped, a slice step flipped, a method swapped for a look-alike, a
string changed, a `not` or a minus dropped, or the last statement dropped. The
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
    when there is none (`total = sum(xs)`), the last statement's value
    replaced by None."""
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
        last = tree.body[-1]
        if isinstance(
            last, (ast.Assign, ast.AnnAssign, ast.AugAssign, ast.Expr, ast.Return)
        ):
            t = ast.parse(code)
            t.body[-1].value = ast.Constant(None)
            text = ast.unparse(t)
            if text != base:
                out.append(("value replaced by None", text))
    return out
