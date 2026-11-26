# ---
# id: lc.burst-balloons
# title: Burst Balloons
# kind: problem
# topics: [dp, array]
# patterns: [dp-2d]
# structures: [matrix]
# difficulty: hard
# sources: [neetcode-150]
# tags: [interval-dp]
# leetcode: {id: 312, slug: burst-balloons}
# complexity: {time: "O(n^3)", space: "O(n^2)"}
# prompt: A row of balloons each carries a number. Popping one earns the product of
#   its number and the numbers of its current left and right neighbours (a missing
#   neighbour counts as 1), after which those neighbours become adjacent. Return the
#   largest total you can earn by popping all of them.
# notes: Pad both ends with 1 and pick the balloon popped LAST in the open interval
#   (l, r): its neighbours are then exactly l and r, so the two sides are independent.
#   Fill dp[l][r] by increasing gap length.
# ---
from itertools import permutations
from random import Random
from typing import List


# @prefill-start
class Solution:
    def maxCoins(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        nums = [1] + nums + [1]
        n = len(nums)
        dp = [[0] * n for _ in range(n)]
        for length in range(2, n):
            for l in range(n - length):
                r = l + length
                for i in range(l + 1, r):
                    coins = nums[l] * nums[i] * nums[r] + dp[l][i] + dp[i][r]
                    dp[l][r] = max(dp[l][r], coins)
        return dp[0][n - 1]


# @type-end


# @tests
def brute_force(nums):
    best = 0
    for order in permutations(range(len(nums))):
        alive = list(range(len(nums)))
        total = 0
        for i in order:
            k = alive.index(i)
            left = nums[alive[k - 1]] if k > 0 else 1
            right = nums[alive[k + 1]] if k + 1 < len(alive) else 1
            total += left * nums[i] * right
            alive.pop(k)
        best = max(best, total)
    return best


def test_small():
    s = Solution()
    assert s.maxCoins([7]) == 7
    assert s.maxCoins([2, 3]) == 9
    assert s.maxCoins([0, 4, 0]) == 4
    assert s.maxCoins([]) == 0


def test_input_not_changed():
    s = Solution()
    nums = [5, 1, 2]
    assert s.maxCoins(nums) == brute_force([5, 1, 2])
    assert nums == [5, 1, 2]


def test_matches_brute_force():
    s = Solution()
    rng = Random(312)
    for _ in range(40):
        nums = [rng.randint(0, 9) for _ in range(rng.randint(1, 6))]
        assert s.maxCoins(nums) == brute_force(nums)
