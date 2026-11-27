# ---
# id: lc.longest-increasing-subsequence
# title: Longest Increasing Subsequence
# kind: problem
# topics: [dp, array]
# patterns: [dp-1d, dp-on-subsequences]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 300, slug: longest-increasing-subsequence}
# related: [pattern.dp.lis]
# complexity: {time: "O(n^2)", space: "O(n)"}
# prompt: Pick elements of nums in their original order, skipping any you like, so
#   that every picked value is strictly larger than the one before it. Return the
#   largest number of elements such a pick can contain.
# notes: dp[i] is the longest increasing run that ends at index i: 1 plus the best
#   dp[j] of an earlier, strictly smaller value. The answer is max(dp), not dp[-1].
#   pattern.dp.lis shows the O(n log n) tails + bisect version.
# ---
import random
from itertools import combinations
from typing import List


# @prefill-start
class Solution:
    def lengthOfLIS(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        dp = [1] * len(nums)
        for i in range(len(nums)):
            for j in range(i):
                if nums[j] < nums[i]:  # @blank
                    dp[i] = max(dp[i], dp[j] + 1)  # @blank
        return max(dp)


# @type-end


# @tests
def brute_lis(nums):
    for size in range(len(nums), 0, -1):
        for picked in combinations(nums, size):
            if all(a < b for a, b in zip(picked, picked[1:])):
                return size
    return 0


def test_examples():
    s = Solution()
    assert s.lengthOfLIS([4, 10, 4, 3, 8, 9]) == 3
    assert s.lengthOfLIS([0, 8, 4, 12, 2, 10, 6, 14]) == 4
    assert s.lengthOfLIS([2, 5, 3, 7, 1, 8]) == 4
    assert s.lengthOfLIS([1, 2, 3]) == 3


def test_edges():
    s = Solution()
    assert s.lengthOfLIS([5]) == 1
    assert s.lengthOfLIS([3, 3, 3]) == 1
    assert s.lengthOfLIS([9, 7, 5]) == 1
    assert s.lengthOfLIS([1, 5, 2, 3]) == 3


def test_random_against_brute():
    s = Solution()
    rng = random.Random(300)
    for _ in range(300):
        nums = [rng.randint(-5, 5) for _ in range(rng.randint(1, 9))]
        assert s.lengthOfLIS(nums) == brute_lis(nums)
