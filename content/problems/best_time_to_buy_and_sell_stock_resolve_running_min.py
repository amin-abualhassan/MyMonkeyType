# ---
# id: lc.best-time-to-buy-and-sell-stock.resolve-running-min
# title: "Best Time to Buy And Sell Stock (re-solve: running minimum price)"
# kind: problem
# topics: [array, greedy]
# patterns: [greedy]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 121, slug: best-time-to-buy-and-sell-stock}
# complexity: {time: "O(n)", space: "O(1)"}
# variant_of: lc.best-time-to-buy-and-sell-stock
# drill_type: resolve
# recall: true
# requires: [min]
# prompt: Re-solve Best Time to Buy and Sell Stock from a blank editor, in this style -
#   keep the cheapest price seen so far and, each day, the best profit from selling
#   at today's price.
# notes: Update the minimum before the profit so a single day gives 0, never a
#   negative. One pass, O(1) space, and no need to know the buy day.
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
    pairs = [
        prices[j] - prices[i]
        for i in range(len(prices))
        for j in range(i + 1, len(prices))
    ]
    return max(pairs + [0])


def test_low_after_high():
    s = Solution()
    assert s.maxProfit([6, 8, 1, 2]) == 2
    assert s.maxProfit([2, 10, 1, 4]) == 8
    assert s.maxProfit([5, 4, 3, 2, 1]) == 0


def test_tiny():
    s = Solution()
    assert s.maxProfit([]) == 0
    assert s.maxProfit([7]) == 0
    assert s.maxProfit([1, 2]) == 1
    assert s.maxProfit([0, 0, 0]) == 0


def test_random_against_brute():
    rng = random.Random(1211)
    for _ in range(300):
        prices = [rng.randint(0, 12) for _ in range(rng.randint(0, 9))]
        assert Solution().maxProfit(prices) == brute_max_profit(prices)
