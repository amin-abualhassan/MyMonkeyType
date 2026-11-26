# ---
# id: pattern.combinatorics.combinations
# title: Backtracking, combinations (choose k of n)
# kind: pattern
# topics: [backtracking, recursion, combinatorics]
# patterns: [backtracking]
# structures: [list]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(k · C(n, k))", space: "O(k) besides the output"}
# prompt: Return every way to choose k elements of nums (distinct values), each
#   combination keeping the order of nums.
# notes: Same shape as subsets, but record only when len(path) == k and stop there.
#   Starting the loop at start (not 0) keeps each combination in index order, so
#   none repeats. Prune with range(start, len(nums) - (k - len(path)) + 1).
# related: [pattern.combinatorics.subsets, pattern.combinatorics.permutations]
# ---
import itertools
import math


# @type-start
def combinations(nums: list[int], k: int) -> list[list[int]]:
    res = []
    path = []

    def backtrack(start: int) -> None:
        if len(path) == k:
            res.append(path[:])
            return
        for i in range(start, len(nums)):
            path.append(nums[i])
            backtrack(i + 1)
            path.pop()

    backtrack(0)
    return res


# @type-end


# @tests
def test_combinations():
    assert combinations([2, 4, 6, 8], 2) == [
        [2, 4],
        [2, 6],
        [2, 8],
        [4, 6],
        [4, 8],
        [6, 8],
    ]
    assert combinations([5, 6, 7], 3) == [[5, 6, 7]]


def test_edges():
    assert combinations([1, 2], 0) == [[]]
    assert combinations([], 0) == [[]]
    assert combinations([1, 2], 3) == []
    assert combinations([8], 1) == [[8]]


def test_matches_itertools():
    for n in range(7):
        nums = [3 * i + 1 for i in range(n)]
        for k in range(n + 2):
            res = combinations(nums, k)
            assert len(res) == math.comb(n, k)
            assert res == [list(c) for c in itertools.combinations(nums, k)]
