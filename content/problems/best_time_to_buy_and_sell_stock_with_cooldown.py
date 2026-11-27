# ---
# id: lc.best-time-to-buy-and-sell-stock-with-cooldown
# title: Best Time to Buy and Sell Stock with Cooldown
# kind: problem
# topics: [dp, array]
# patterns: [state-machine-dp, dp-1d]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 309, slug: best-time-to-buy-and-sell-stock-with-cooldown}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: prices[i] is the price of one share on day i. You may own at most one share
#   at a time and trade as often as you like, but on the day right after a sale you
#   are not allowed to buy. Return the largest total profit you can make.
# notes: Three states per day: hold (own a share), sold (sold today) and rest (no
#   share, free to buy). Buying comes only from rest, so the cooldown is the edge
#   sold -> rest. Update all three at once from yesterday's values.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def maxProfit(self, prices: List[int]) -> int:
        # @prefill-end
        # @type-start
        hold, sold, rest = -float("inf"), 0, 0
        for p in prices:
            hold, sold, rest = max(hold, rest - p), hold + p, max(rest, sold)  # @blank
        return max(sold, rest)


# @type-end


# @tests
def brute_cooldown(prices):
    def go(i, holding):
        if i >= len(prices):
            return 0
        wait = go(i + 1, holding)
        if holding:
            return max(wait, prices[i] + go(i + 2, False))
        return max(wait, -prices[i] + go(i + 1, True))

    return go(0, False)


def test_examples():
    s = Solution()
    assert s.maxProfit([1, 4]) == 3
    assert s.maxProfit([1, 5, 2, 6]) == 5
    assert s.maxProfit([1, 3, 1, 3, 1, 3]) == 4
    assert s.maxProfit([2, 8, 1, 1, 9]) == 14


def test_edges():
    s = Solution()
    assert s.maxProfit([]) == 0
    assert s.maxProfit([5]) == 0
    assert s.maxProfit([9, 7, 4]) == 0
    assert s.maxProfit([3, 3, 3]) == 0


def test_random_against_brute():
    s = Solution()
    rng = random.Random(309)
    for _ in range(300):
        prices = [rng.randint(0, 9) for _ in range(rng.randint(0, 10))]
        assert s.maxProfit(prices) == brute_cooldown(prices)
