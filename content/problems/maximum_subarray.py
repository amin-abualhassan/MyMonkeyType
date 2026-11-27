# ---
# id: lc.maximum-subarray
# title: Maximum Subarray
# kind: problem
# topics: [array, dp, greedy]
# patterns: [dp-1d, greedy]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 53, slug: maximum-subarray}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: Find the largest possible sum of a non-empty run of consecutive elements in
#   a list of integers that may contain negatives.
# notes: Kadane. The best run ending at x either extends the best run ending just
#   before it or starts fresh at x, so cur = max(x, cur + x). Start res at nums[0] so
#   an all-negative list still returns its largest element.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def maxSubArray(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        res = nums[0]
        cur = 0
        for x in nums:
            cur = max(x, cur + x)  # @blank
            res = max(res, cur)
        return res


# @type-end


# @tests
def brute_max_subarray(nums):
    n = len(nums)
    return max(sum(nums[i:j]) for i in range(n) for j in range(i + 1, n + 1))


def test_max_subarray():
    s = Solution()
    assert s.maxSubArray([3, -4, 5, -1, 2, -6, 1]) == 6
    assert s.maxSubArray([2, -1, 2, -1, 2]) == 4
    assert s.maxSubArray([-1, 8, -20, 7]) == 8


def test_edges():
    s = Solution()
    assert s.maxSubArray([-7]) == -7
    assert s.maxSubArray([-3, -1, -2]) == -1
    assert s.maxSubArray([0, 0]) == 0
    assert s.maxSubArray([4, 5, 6]) == 15


def test_random_against_brute():
    rng = random.Random(53)
    for _ in range(300):
        nums = [rng.randint(-10, 10) for _ in range(rng.randint(1, 9))]
        assert Solution().maxSubArray(nums) == brute_max_subarray(nums)
