# ---
# id: lc.target-sum
# title: Target Sum
# kind: problem
# topics: [dp, array, math]
# patterns: [knapsack, dp-1d]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 494, slug: target-sum}
# related: [pattern.dp.memo-dfs, pattern.dp.knapsack-01, lc.partition-equal-subset-sum]
# complexity: {time: "O(n * sum)", space: "O(sum)"}
# prompt: Write a plus or a minus sign in front of every number in nums (none of them
#   negative) and add everything up. Count the sign choices whose result is exactly
#   target.
# notes: If P is the plus group, P - (total - P) = target, so P = (total + target) / 2:
#   count subsets with that sum (0/1 knapsack, sweeping downwards). No answer when the
#   goal is odd or |target| > total. A zero doubles the count (+0 and -0).
# ---
import random
from itertools import product
from typing import List


# @prefill-start
class Solution:
    def findTargetSumWays(self, nums: List[int], target: int) -> int:
        # @prefill-end
        # @type-start
        total = sum(nums)
        if abs(target) > total or (total + target) % 2:  # @blank
            return 0
        goal = (total + target) // 2
        dp = [1] + [0] * goal
        for num in nums:
            for t in range(goal, num - 1, -1):
                dp[t] += dp[t - num]  # @blank
        return dp[goal]


# @type-end


# @tests
def brute_ways(nums, target):
    ways = 0
    for signs in product((1, -1), repeat=len(nums)):
        if sum(s * x for s, x in zip(signs, nums)) == target:
            ways += 1
    return ways


def test_examples():
    s = Solution()
    assert s.findTargetSumWays([2, 2, 2], 2) == 3
    assert s.findTargetSumWays([1, 2, 3, 4], 0) == 2
    assert s.findTargetSumWays([0, 0, 1], 1) == 4
    assert s.findTargetSumWays([3], -3) == 1


def test_impossible_and_edges():
    s = Solution()
    assert s.findTargetSumWays([0], 0) == 2
    assert s.findTargetSumWays([3], 2) == 0
    assert s.findTargetSumWays([1, 2], 5) == 0
    assert s.findTargetSumWays([1, 2], -5) == 0
    assert s.findTargetSumWays([1, 1, 1], 2) == 0


def test_random_against_brute():
    s = Solution()
    rng = random.Random(494)
    for _ in range(300):
        nums = [rng.randint(0, 5) for _ in range(rng.randint(1, 8))]
        target = rng.randint(-10, 10)
        assert s.findTargetSumWays(nums, target) == brute_ways(nums, target)
