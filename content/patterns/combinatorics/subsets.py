# ---
# id: pattern.combinatorics.subsets
# title: Backtracking, all subsets
# kind: pattern
# topics: [backtracking, recursion, combinatorics]
# patterns: [backtracking]
# structures: [list]
# difficulty: medium
# sources: [core]
# tags: [power-set]
# complexity: {time: "O(n · 2^n)", space: "O(n) besides the output"}
# prompt: Return every subset of nums (distinct values), each one keeping the order
#   of nums. The empty subset counts.
# notes: Every call records the current path, then tries each next element from
#   start onward: append, recurse with i + 1, pop. Store a copy (path[:]) because
#   path keeps changing.
# related: [pattern.combinatorics.combinations, pattern.combinatorics.permutations]
# ---
import random
from itertools import combinations


# @type-start
def subsets(nums: list[int]) -> list[list[int]]:
    res = []
    path = []

    def backtrack(start: int) -> None:
        res.append(path[:])
        for i in range(start, len(nums)):
            path.append(nums[i])
            backtrack(i + 1)
            path.pop()

    backtrack(0)
    return res


# @type-end


# @tests
def test_subsets_order():
    assert subsets([2, 4, 6]) == [
        [],
        [2],
        [2, 4],
        [2, 4, 6],
        [2, 6],
        [4],
        [4, 6],
        [6],
    ]


def test_edges():
    assert subsets([]) == [[]]
    assert subsets([7]) == [[], [7]]
    assert len(subsets([4, 5, 6, 7])) == 16


def test_matches_itertools():
    rng = random.Random(31)
    for n in range(7):
        nums = rng.sample(range(-20, 20), n)
        expected = [list(c) for size in range(n + 1) for c in combinations(nums, size)]
        assert sorted(subsets(nums)) == sorted(expected)
