# ---
# id: lc.combination-sum
# title: Combination Sum
# kind: problem
# topics: [backtracking, recursion, combinatorics]
# patterns: [backtracking]
# structures: [list]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 39, slug: combination-sum}
# complexity: {time: "O(n^(t/m)), t = target, m = min candidate", space: "O(t/m)"}
# prompt: candidates holds distinct positive integers. Find every way to reach the sum
#   target by picking candidates, where any candidate may be picked again and again.
#   Picks that differ only in their order are the same pick, so report each one once.
# notes: Recurse with i, not i + 1, so the same candidate can be taken again; looping
#   from start keeps every pick in index order, so no reordering repeats. After sorting,
#   break as soon as a candidate is bigger than what remains.
# related: [pattern.combinatorics.combinations]
# ---
import random
from itertools import combinations_with_replacement
from typing import List


# @prefill-start
class Solution:
    def combinationSum(self, candidates: List[int], target: int) -> List[List[int]]:
        # @prefill-end
        # @type-start
        candidates.sort()
        res = []
        path = []

        def backtrack(start: int, remain: int) -> None:
            if remain == 0:
                res.append(path[:])
                return
            for i in range(start, len(candidates)):
                if candidates[i] > remain:
                    break
                path.append(candidates[i])
                backtrack(i, remain - candidates[i])  # @blank
                path.pop()

        backtrack(0, target)
        return res


# @type-end


# @tests
def normalise(groups):
    return sorted(tuple(sorted(g)) for g in groups)


def brute_combination_sum(candidates, target):
    found = set()
    for size in range(1, target // min(candidates) + 1):
        for combo in combinations_with_replacement(sorted(candidates), size):
            if sum(combo) == target:
                found.add(combo)
    return sorted(found)


def test_combination_sum():
    s = Solution()
    assert normalise(s.combinationSum([3, 5, 2], 8)) == [
        (2, 2, 2, 2),
        (2, 3, 3),
        (3, 5),
    ]
    assert normalise(s.combinationSum([4, 9], 13)) == [(4, 9)]
    assert normalise(s.combinationSum([5], 15)) == [(5, 5, 5)]


def test_edges():
    s = Solution()
    assert s.combinationSum([4, 6], 3) == []
    assert s.combinationSum([7, 3], 5) == []
    assert s.combinationSum([2], 2) == [[2]]
    assert len(s.combinationSum([1, 2], 6)) == 4


def test_random_against_brute():
    rng = random.Random(39)
    for _ in range(250):
        candidates = rng.sample(range(2, 10), rng.randint(1, 4))
        target = rng.randint(1, 20)
        res = Solution().combinationSum(candidates[:], target)
        assert len(res) == len(set(normalise(res)))
        assert normalise(res) == brute_combination_sum(candidates, target)
