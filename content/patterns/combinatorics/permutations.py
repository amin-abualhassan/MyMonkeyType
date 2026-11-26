# ---
# id: pattern.combinatorics.permutations
# title: Backtracking, all permutations (used flags)
# kind: pattern
# topics: [backtracking, recursion, combinatorics]
# patterns: [backtracking]
# structures: [list]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(n · n!)", space: "O(n) besides the output"}
# prompt: Return every ordering of nums (distinct values).
# notes: Each level picks any element not used yet: mark it, append, recurse, then
#   pop and unmark. Record a copy when path is full. With duplicate values, sort
#   first and skip nums[i] == nums[i - 1] when used[i - 1] is False.
# related: [pattern.combinatorics.subsets, pattern.combinatorics.combinations]
# ---
import itertools
import math


# @type-start
def permutations(nums: list[int]) -> list[list[int]]:
    res = []
    path = []
    used = [False] * len(nums)

    def backtrack() -> None:
        if len(path) == len(nums):
            res.append(path[:])
            return
        for i in range(len(nums)):
            if used[i]:
                continue
            used[i] = True
            path.append(nums[i])
            backtrack()
            path.pop()
            used[i] = False

    backtrack()
    return res


# @type-end


# @tests
def test_permutations():
    assert permutations([7, 8, 9]) == [
        [7, 8, 9],
        [7, 9, 8],
        [8, 7, 9],
        [8, 9, 7],
        [9, 7, 8],
        [9, 8, 7],
    ]
    assert permutations([0, -1]) == [[0, -1], [-1, 0]]


def test_edges():
    assert permutations([]) == [[]]
    assert permutations([9]) == [[9]]


def test_matches_itertools():
    for n in range(6):
        nums = [10 * i - 7 for i in range(n)]
        res = permutations(nums)
        assert len(res) == math.factorial(n)
        assert res == [list(p) for p in itertools.permutations(nums)]
