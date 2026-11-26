# ---
# id: py.functools
# title: functools essentials
# kind: idiom
# topics: [functional]
# difficulty: easy
# sources: [core]
# items:
#   - id: cache
#     title: Memoised recursion with @cache
#     topics: [recursion, dp, functional]
#     patterns: [memoization, dp-1d]
#     difficulty: medium
#     complexity: {time: "O(n)", space: "O(n)"}
#     notes: "@cache keys on the arguments, so they must be hashable (tuples, not lists).
#       Define dfs inside the function so every call starts with a fresh cache; very
#       deep recursion still needs sys.setrecursionlimit or a bottom-up loop."
#   - id: reduce-partial
#     title: reduce and partial
#     tags: [gotcha]
#     notes: Give reduce an initial value, or an empty iterable raises TypeError. partial
#       freezes some arguments of a function (positional or keyword) into a new callable.
# ---
import operator
from functools import cache, partial, reduce

nums = [3, 5, 6, 5, 3]


# @item cache
def count_ways(n: int) -> int:
    @cache
    def dfs(i: int) -> int:
        if i > n:
            return 0
        if i == n:
            return 1
        return dfs(i + 1) + dfs(i + 2)

    return dfs(0)


# @item reduce-partial
product_all = reduce(lambda acc, x: acc * x, nums, 1)
xor_all = reduce(operator.xor, nums, 0)
from_binary = partial(int, base=2)
value = from_binary("1011")


# @tests
def test_cache():
    assert count_ways(0) == 1
    assert count_ways(1) == 1
    assert count_ways(2) == 2
    assert count_ways(5) == 8
    assert count_ways(80) == 37889062373143906

    @cache
    def total(xs) -> int:
        return sum(xs)

    assert total((1, 2)) == 3
    try:
        total([1, 2])
        raised = False
    except TypeError:
        raised = True
    assert raised


def test_reduce_partial():
    assert product_all == 1350
    assert xor_all == 6
    assert value == 11
    assert reduce(operator.add, [], 0) == 0
    try:
        reduce(operator.add, [])
        raised = False
    except TypeError:
        raised = True
    assert raised
    assert partial(pow, 2)(10) == 1024
