# ---
# id: lc.best-time-to-buy-and-sell-stock
# title: Best Time to Buy And Sell Stock
# kind: problem
# topics: [array, greedy]
# patterns: [greedy, sliding-window]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 121, slug: best-time-to-buy-and-sell-stock}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: A list holds a stock's price on consecutive days. Buy once and sell once on a
#   later day to make the biggest profit; return that profit, or 0 when no trade
#   makes money.
# notes: Track the lowest price seen so far; selling today earns price - min_price.
#   One pass, and there's no need to remember on which day the minimum was.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def maxProfit(self, prices: List[int]) -> int:
        # @prefill-end
        # @type-start
        min_price = float("inf")
        res = 0
        for price in prices:
            min_price = min(min_price, price)
            res = max(res, price - min_price)  # @blank
        return res


# @type-end


# @tests
def brute_max_profit(prices):
    n = len(prices)
    best = 0
    for i in range(n):
        for j in range(i + 1, n):
            best = max(best, prices[j] - prices[i])
    return best


def test_examples():
    s = Solution()
    assert s.maxProfit([9, 2, 6, 1, 4]) == 4
    assert s.maxProfit([4, 9, 1, 5]) == 5
    assert s.maxProfit([3, 1, 2, 8]) == 7


def test_edges():
    s = Solution()
    assert s.maxProfit([8, 6, 3]) == 0
    assert s.maxProfit([5]) == 0
    assert s.maxProfit([3, 3]) == 0
    assert s.maxProfit([]) == 0


def test_random_against_brute():
    rng = random.Random(121)
    for _ in range(400):
        prices = [rng.randint(0, 15) for _ in range(rng.randint(1, 9))]
        assert Solution().maxProfit(prices) == brute_max_profit(prices)
