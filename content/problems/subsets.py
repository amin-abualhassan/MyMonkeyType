# ---
# id: lc.subsets
# title: Subsets
# kind: problem
# topics: [backtracking, recursion, combinatorics]
# patterns: [backtracking]
# structures: [list]
# difficulty: medium
# sources: [neetcode-150, grind-75]
# leetcode: {id: 78, slug: subsets}
# complexity: {time: "O(n * 2^n)", space: "O(n) besides the output"}
# prompt: The values in nums are all different. List every subset of nums, from the
#   empty one up to nums itself, each exactly once. Neither the order of the subsets
#   nor the order of the values inside one matters.
# notes: Record the path at every call, not only at the leaves, then try each later
#   element: append, recurse with i + 1, pop. Store a copy (path[:]) because path
#   keeps changing.
# related: [pattern.combinatorics.subsets]
# ---
import random
from itertools import combinations
from typing import List


# @prefill-start
class Solution:
    def subsets(self, nums: List[int]) -> List[List[int]]:
        # @prefill-end
        # @type-start
        res = []
        path = []

        def backtrack(start: int) -> None:
            res.append(path[:])  # @blank
            for i in range(start, len(nums)):
                path.append(nums[i])
                backtrack(i + 1)  # @blank
                path.pop()

        backtrack(0)
        return res


# @type-end


# @tests
def normalise(groups):
    return sorted(sorted(g) for g in groups)


def brute_subsets(nums):
    return [list(c) for size in range(len(nums) + 1) for c in combinations(nums, size)]


def test_subsets():
    s = Solution()
    assert normalise(s.subsets([3, 1, 2])) == normalise(
        [[], [1], [2], [3], [1, 2], [1, 3], [2, 3], [1, 2, 3]]
    )
    assert normalise(s.subsets([-4, 0])) == [[], [-4], [-4, 0], [0]]


def test_edges():
    s = Solution()
    assert s.subsets([]) == [[]]
    assert s.subsets([9]) == [[], [9]]
    res = s.subsets([5, 6, 7, 8, 9])
    assert len(res) == 32
    assert len({tuple(sorted(g)) for g in res}) == 32


def test_random_against_brute():
    rng = random.Random(78)
    for _ in range(250):
        nums = rng.sample(range(-10, 11), rng.randint(0, 6))
        res = Solution().subsets(nums[:])
        assert normalise(res) == normalise(brute_subsets(nums))
