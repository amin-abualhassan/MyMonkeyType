# ---
# id: lc.partition-equal-subset-sum
# title: Partition Equal Subset Sum
# kind: problem
# topics: [dp, array]
# patterns: [knapsack, dp-1d]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150, grind-75]
# leetcode: {id: 416, slug: partition-equal-subset-sum}
# related: [pattern.dp.knapsack-01, lc.target-sum]
# complexity: {time: "O(n * sum)", space: "O(sum)"}
# prompt: Decide whether the positive numbers in nums can be split into two groups
#   with the same total. Every number goes into exactly one of the groups.
# notes: An odd total is impossible; otherwise ask whether some subset reaches half
#   the total (0/1 knapsack). Sweep t downwards so each number is used at most once;
#   sweeping upwards would let it be reused.
# ---
import random
from itertools import product
from typing import List


# @prefill-start
class Solution:
    def canPartition(self, nums: List[int]) -> bool:
        # @prefill-end
        # @type-start
        total = sum(nums)
        if total % 2:
            return False
        target = total // 2
        dp = [True] + [False] * target
        for num in nums:
            for t in range(target, num - 1, -1):  # @blank
                dp[t] = dp[t] or dp[t - num]  # @blank
        return dp[target]


# @type-end


# @tests
def brute_partition(nums):
    total = sum(nums)
    for pick in product((0, 1), repeat=len(nums)):
        if 2 * sum(x for x, p in zip(nums, pick) if p) == total:
            return True
    return False


def test_examples():
    s = Solution()
    assert s.canPartition([3, 3, 2, 2, 2]) is True
    assert s.canPartition([100, 1, 99]) is True
    assert s.canPartition([2, 2, 3, 5]) is False
    assert s.canPartition([1, 2, 4]) is False


def test_edges():
    s = Solution()
    assert s.canPartition([1]) is False
    assert s.canPartition([4, 4]) is True
    assert s.canPartition([6, 2]) is False
    assert s.canPartition([1, 1, 1, 1]) is True


def test_random_against_brute():
    s = Solution()
    rng = random.Random(416)
    for _ in range(300):
        nums = [rng.randint(1, 10) for _ in range(rng.randint(1, 10))]
        assert s.canPartition(nums) == brute_partition(nums)
