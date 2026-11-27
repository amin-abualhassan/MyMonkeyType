# ---
# id: lc.min-cost-climbing-stairs
# title: Min Cost Climbing Stairs
# kind: problem
# topics: [dp, array]
# patterns: [dp-1d]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150]
# leetcode: {id: 746, slug: min-cost-climbing-stairs}
# related: [lc.climbing-stairs]
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: Standing on step i of a staircase costs cost[i], and from there you climb
#   one or two steps. You may begin on step 0 or step 1. Return the smallest total
#   you pay to get past the last step.
# notes: dp[i] is the cheapest way to arrive at step i, with dp[0] = dp[1] = 0; the
#   top is step n (one past the end), reached from n - 1 or n - 2 after paying there.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def minCostClimbingStairs(self, cost: List[int]) -> int:
        # @prefill-end
        # @type-start
        n = len(cost)
        dp = [0] * (n + 1)
        for i in range(2, n + 1):
            dp[i] = min(dp[i - 1] + cost[i - 1], dp[i - 2] + cost[i - 2])  # @blank
        return dp[n]


# @type-end


# @tests
def brute_min_cost(cost):
    def walk(i):
        if i >= len(cost):
            return 0
        return cost[i] + min(walk(i + 1), walk(i + 2))

    return min(walk(0), walk(1))


def test_examples():
    s = Solution()
    assert s.minCostClimbingStairs([5, 3]) == 3
    assert s.minCostClimbingStairs([4, 1, 4, 1, 4]) == 2
    assert s.minCostClimbingStairs([7, 2, 2, 7]) == 4
    assert s.minCostClimbingStairs([10, 1, 10, 10, 1, 10]) == 12


def test_edges():
    s = Solution()
    assert s.minCostClimbingStairs([0, 0, 0, 0]) == 0
    assert s.minCostClimbingStairs([9, 9]) == 9
    assert s.minCostClimbingStairs([1, 9, 9, 1]) == 10


def test_random_against_brute():
    s = Solution()
    rng = random.Random(746)
    for _ in range(300):
        cost = [rng.randint(0, 9) for _ in range(rng.randint(2, 11))]
        assert s.minCostClimbingStairs(cost) == brute_min_cost(cost)
