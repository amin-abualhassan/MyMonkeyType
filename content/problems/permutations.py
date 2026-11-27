# ---
# id: lc.permutations
# title: Permutations
# kind: problem
# topics: [backtracking, recursion, combinatorics]
# patterns: [backtracking]
# structures: [list]
# difficulty: medium
# sources: [neetcode-150, grind-75]
# leetcode: {id: 46, slug: permutations}
# complexity: {time: "O(n * n!)", space: "O(n) besides the output"}
# prompt: nums holds distinct integers. Produce every arrangement of all its values,
#   each one exactly once; the arrangements may come in any order.
# notes: Each level picks any value not used yet: mark it, append, recurse, then pop
#   and unmark. Record a copy once path holds every value.
# blanks: ["used[i] = True", "used[i] = False"]
# related: [pattern.combinatorics.permutations]
# ---
import itertools
import math
import random
from typing import List


# @prefill-start
class Solution:
    def permute(self, nums: List[int]) -> List[List[int]]:
        # @prefill-end
        # @type-start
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
def brute_permute(nums):
    return [list(p) for p in itertools.permutations(nums)]


def test_permute():
    s = Solution()
    assert sorted(s.permute([3, 1, 2])) == [
        [1, 2, 3],
        [1, 3, 2],
        [2, 1, 3],
        [2, 3, 1],
        [3, 1, 2],
        [3, 2, 1],
    ]
    assert sorted(s.permute([-5, 0])) == [[-5, 0], [0, -5]]


def test_edges():
    s = Solution()
    assert s.permute([4]) == [[4]]
    assert s.permute([]) == [[]]
    res = s.permute([1, 2, 3, 4, 5])
    assert len(res) == math.factorial(5)
    assert len({tuple(p) for p in res}) == math.factorial(5)


def test_random_against_brute():
    rng = random.Random(46)
    for _ in range(200):
        nums = rng.sample(range(-9, 10), rng.randint(0, 5))
        res = Solution().permute(nums[:])
        assert sorted(res) == sorted(brute_permute(nums))
