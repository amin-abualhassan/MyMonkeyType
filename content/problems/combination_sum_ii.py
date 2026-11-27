# ---
# id: lc.combination-sum-ii
# title: Combination Sum II
# kind: problem
# topics: [backtracking, recursion, combinatorics, sorting]
# patterns: [backtracking]
# structures: [list]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 40, slug: combination-sum-ii}
# complexity: {time: "O(n * 2^n)", space: "O(n) besides the output"}
# prompt: candidates holds positive integers, possibly repeated. Find every distinct
#   group of them that adds up to target, using each position of candidates at most
#   once. Groups made of the same values are one group and are reported once.
# notes: Sort, then at each level skip a value equal to the one just tried (i > start)
#   so equal groups are built only once. Recurse with i + 1 because every element is
#   used at most once, and break when a value exceeds what remains.
# related: [lc.combination-sum, lc.subsets-ii]
# ---
import random
from itertools import combinations
from typing import List


# @prefill-start
class Solution:
    def combinationSum2(self, candidates: List[int], target: int) -> List[List[int]]:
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
                if i > start and candidates[i] == candidates[i - 1]:  # @blank
                    continue
                if candidates[i] > remain:
                    break
                path.append(candidates[i])
                backtrack(i + 1, remain - candidates[i])  # @blank
                path.pop()

        backtrack(0, target)
        return res


# @type-end


# @tests
def normalise(groups):
    return sorted(tuple(sorted(g)) for g in groups)


def brute_combination_sum2(candidates, target):
    found = set()
    for size in range(1, len(candidates) + 1):
        for combo in combinations(sorted(candidates), size):
            if sum(combo) == target:
                found.add(combo)
    return sorted(found)


def test_combination_sum2():
    s = Solution()
    res = s.combinationSum2([2, 5, 2, 1, 3], 5)
    assert normalise(res) == [(1, 2, 2), (2, 3), (5,)]
    assert normalise(s.combinationSum2([4, 4, 4, 4], 8)) == [(4, 4)]
    assert normalise(s.combinationSum2([1, 1, 2, 3], 4)) == [(1, 1, 2), (1, 3)]


def test_edges():
    s = Solution()
    assert s.combinationSum2([6, 7], 5) == []
    assert s.combinationSum2([3], 3) == [[3]]
    assert s.combinationSum2([2, 2], 6) == []
    assert s.combinationSum2([1, 2, 3], 6) == [[1, 2, 3]]


def test_random_against_brute():
    rng = random.Random(40)
    for _ in range(300):
        candidates = [rng.randint(1, 6) for _ in range(rng.randint(1, 8))]
        target = rng.randint(1, 12)
        res = Solution().combinationSum2(candidates[:], target)
        assert len(res) == len(set(normalise(res)))
        assert normalise(res) == brute_combination_sum2(candidates, target)
