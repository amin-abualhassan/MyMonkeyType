"""Mutation spot-check for syntax drills (Phase 2.5, D3.4).

usage: python tools/drill_mutation_check.py [--seed N] [--count N] [--all]

Picks drills at random (seeded), changes each answer slightly (a number off
by one, a comparison or arithmetic operator swapped, a slice step flipped,
a method swapped for a look-alike, a string changed, the last line dropped)
and runs the item's own checks (tools/drill_runner.py) on the mutant: they
must fail. Prints every mutant that survives (a check too weak to catch it)
and the kill rate. Exit code 1 when a drill has a mutant that survives and
no mutant that dies, so a drill whose check catches nothing fails the run.
"""

from __future__ import annotations

import argparse
import ast
import multiprocessing
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from drill_runner import attempt, NOVALUE  # noqa: E402
from validate_snippets import (  # noqa: E402
    DEFAULT_CONTENT,
    load_vocab,
    parse_all,
)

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


def mutants(code: str) -> list[tuple[str, str]]:
    """Every single-site mutant of code, plus dropping its last statement."""
    try:
        tree = ast.parse(code)
    except SyntaxError:
        return []
    counter = Mutator(-1)
    counter.visit(ast.parse(code))
    out: list[tuple[str, str]] = []
    for k in range(counter.seen):
        m = Mutator(k)
        t = m.visit(ast.parse(code))
        ast.fix_missing_locations(t)
        try:
            text = ast.unparse(t)
        except Exception:  # noqa: BLE001 (an unparsable mutant is skipped)
            continue
        if text != ast.unparse(tree):
            out.append((m.done, text))
    if len(tree.body) > 1:
        out.append(("last statement dropped", ast.unparse(tree.body[:-1])))
    return out


MUTANT_TIMEOUT_S = 5


class Judge:
    """Runs `killed` in a worker process with a time limit: a mutant that
    loops forever counts as caught (it never gives the expected result)."""

    def __init__(self) -> None:
        self.pool = multiprocessing.Pool(1)

    def __call__(self, item: dict, preamble: str, code: str) -> bool:
        job = self.pool.apply_async(killed, (item, preamble, code))
        try:
            return job.get(timeout=MUTANT_TIMEOUT_S)
        except multiprocessing.TimeoutError:
            self.pool.terminate()
            self.pool = multiprocessing.Pool(1)
            return True

    def close(self) -> None:
        self.pool.terminate()


def killed(item: dict, preamble: str, code: str) -> bool:
    """Does the item's check catch this answer?"""
    if item.get("drillType") == "predict":
        try:
            if ast.literal_eval(code) == ast.literal_eval(item["answer"]):
                return False  # an equivalent literal is no mutant
        except (ValueError, SyntaxError):
            return True
    found, value = attempt(item, preamble, code, "mutant")
    if found:
        return True
    return item.get("expect") is not None and value is NOVALUE


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--seed", type=int, default=2026)
    ap.add_argument("--count", type=int, default=30)
    ap.add_argument("--all", action="store_true", help="every drill, not a sample")
    ap.add_argument("--mutants", type=int, default=3, help="mutants per drill")
    ap.add_argument(
        "--file",
        action="append",
        default=[],
        help="only drills in this file (path under content/ or absolute); repeatable",
    )
    args = ap.parse_args()

    content = DEFAULT_CONTENT
    parsed = parse_all(content, load_vocab(content))
    wanted = {Path(f).resolve().as_posix().lower() for f in args.file}
    drills = []
    for rel, (p, _, _) in parsed.items():
        if wanted and (content / rel).resolve().as_posix().lower() not in wanted:
            continue
        for u in p.units:
            if u["kind"] == "drill":
                drills.append((u, p.preamble))
    rng = random.Random(args.seed)
    chosen = drills if args.all else rng.sample(drills, min(args.count, len(drills)))
    total = dead = 0
    weak: list[str] = []
    judge = Judge()
    for u, preamble in chosen:
        item = {
            "id": u["id"],
            "drillType": u["drillType"],
            "prompt": u["prompt"],
            "setup": u["prefill"],
            "answer": u["target"],
            "alternatives": u["alternatives"],
            "expect": u["expect"],
            "expectStdout": u["expectStdout"],
            "check": u["check"],
        }
        ms = mutants(u["target"])
        rng.shuffle(ms)
        picked = ms[: args.mutants]
        kills = 0
        for what, code in picked:
            total += 1
            if judge(item, preamble, code):
                dead += 1
                kills += 1
            else:
                print(f"survived  {u['id']}: {what}\n          {code!r}")
        if picked and kills == 0:
            weak.append(u["id"])
    judge.close()
    rate = dead / total if total else 1.0
    print(
        f"drill mutants: {dead}/{total} killed ({rate:.0%}) over {len(chosen)} drill(s)"
    )
    if weak:
        print("drills whose check caught none of its mutants: " + ", ".join(weak))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
