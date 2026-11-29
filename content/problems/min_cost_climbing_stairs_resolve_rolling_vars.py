# ---
# id: lc.min-cost-climbing-stairs.resolve-rolling-vars
# title: "Min Cost Climbing Stairs (re-solve: two rolling variables)"
# kind: problem
# topics: [dp, array]
# patterns: [dp-1d]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150]
# leetcode: {id: 746, slug: min-cost-climbing-stairs}
# complexity: {time: "O(n)", space: "O(1)"}
# variant_of: lc.min-cost-climbing-stairs
# drill_type: resolve
# recall: true
# forbids: [List]
# prompt: Re-solve Min Cost Climbing Stairs from a blank editor, in this style - two
#   rolling variables holding the cheapest cost to reach the two latest steps.
# notes: prev and cur are dp[i - 2] and dp[i - 1]; one tuple assignment shifts both
#   forward, so the cost drops to O(1) space with the same recurrence.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def minCostClimbingStairs(self, cost: List[int]) -> int:
        # @prefill-end
        # @type-start
        prev, cur = 0, 0
        for i in range(2, len(cost) + 1):
            prev, cur = cur, min(cur + cost[i - 1], prev + cost[i - 2])  # @blank
        return cur


# @type-end


# @tests
def brute_min_cost(cost):
    def walk(i):
        if i >= len(cost):
            return 0
        return cost[i] + min(walk(i + 1), walk(i + 2))

    return min(walk(0), walk(1))


def test_skip_the_expensive():
    s = Solution()
    assert s.minCostClimbingStairs([7, 3]) == 3
    assert s.minCostClimbingStairs([2, 9, 2, 9, 2]) == 6
    assert s.minCostClimbingStairs([0, 5, 5, 0]) == 5


def test_edges():
    s = Solution()
    assert s.minCostClimbingStairs([3, 3]) == 3
    assert s.minCostClimbingStairs([1, 1, 1, 1, 1, 1]) == 3
    assert s.minCostClimbingStairs([0, 0, 0]) == 0


def test_random_against_brute():
    rng = random.Random(7462)
    for _ in range(300):
        cost = [rng.randint(0, 9) for _ in range(rng.randint(2, 11))]
        assert Solution().minCostClimbingStairs(cost) == brute_min_cost(cost)
