# ---
# id: lc.min-cost-climbing-stairs.resolve-dp-list
# title: "Min Cost Climbing Stairs (re-solve: dp list)"
# kind: problem
# topics: [dp, array]
# patterns: [dp-1d]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150]
# leetcode: {id: 746, slug: min-cost-climbing-stairs}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.min-cost-climbing-stairs
# drill_type: resolve
# recall: true
# requires: [List]
# prompt: Re-solve Min Cost Climbing Stairs from a blank editor, in this style - a dp
#   list of n + 1 entries where dp[i] is the cheapest way to arrive at step i.
# notes: dp[0] = dp[1] = 0 because you may start on either; the top is dp[n], one past
#   the last step. The table is easy to check by hand but uses O(n) space.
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
    n = len(cost)
    best = float("inf")
    stack = [(0, 0), (1, 0)]
    while stack:
        i, paid = stack.pop()
        if i >= n:
            best = min(best, paid)
            continue
        stack.append((i + 1, paid + cost[i]))
        stack.append((i + 2, paid + cost[i]))
    return best


def test_skip_the_expensive():
    s = Solution()
    assert s.minCostClimbingStairs([2, 8]) == 2
    assert s.minCostClimbingStairs([1, 50, 1, 50, 1]) == 3
    assert s.minCostClimbingStairs([6, 1, 1, 6, 1]) == 3


def test_edges():
    s = Solution()
    assert s.minCostClimbingStairs([0, 0]) == 0
    assert s.minCostClimbingStairs([4, 4, 4]) == 4
    assert s.minCostClimbingStairs([9, 0, 9, 0]) == 0


def test_random_against_brute():
    rng = random.Random(7461)
    for _ in range(300):
        cost = [rng.randint(0, 9) for _ in range(rng.randint(2, 10))]
        assert Solution().minCostClimbingStairs(cost) == brute_min_cost(cost)
