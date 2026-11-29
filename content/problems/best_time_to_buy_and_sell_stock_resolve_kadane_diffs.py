# ---
# id: lc.best-time-to-buy-and-sell-stock.resolve-kadane-diffs
# title: "Best Time to Buy And Sell Stock (re-solve: Kadane over daily differences)"
# kind: problem
# topics: [array, dp, greedy]
# patterns: [dp-1d, greedy]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 121, slug: best-time-to-buy-and-sell-stock}
# complexity: {time: "O(n)", space: "O(1)"}
# variant_of: lc.best-time-to-buy-and-sell-stock
# drill_type: resolve
# recall: true
# forbids: [min]
# prompt: Re-solve Best Time to Buy and Sell Stock from a blank editor, in this style -
#   Kadane over the day-to-day price changes, with the running gain floored at 0.
# notes: A trade's profit is the sum of the daily changes between buy and sell, so the
#   answer is the best run of changes. Flooring at 0 means "buy again today".
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def maxProfit(self, prices: List[int]) -> int:
        # @prefill-end
        # @type-start
        res = 0
        cur = 0
        for i in range(1, len(prices)):
            cur = max(0, cur + prices[i] - prices[i - 1])  # @blank
            res = max(res, cur)
        return res


# @type-end


# @tests
def brute_max_profit(prices):
    best = 0
    for i, buy in enumerate(prices):
        for sell in prices[i + 1 :]:
            best = max(best, sell - buy)
    return best


def test_runs_of_changes():
    s = Solution()
    assert s.maxProfit([3, 5, 4, 9]) == 6
    assert s.maxProfit([9, 1, 3, 0, 2]) == 2
    assert s.maxProfit([4, 1, 6, 2, 8]) == 7


def test_no_gain_and_tiny():
    s = Solution()
    assert s.maxProfit([]) == 0
    assert s.maxProfit([5]) == 0
    assert s.maxProfit([6, 6, 2]) == 0


def test_random_against_brute():
    rng = random.Random(1212)
    for _ in range(300):
        prices = [rng.randint(0, 12) for _ in range(rng.randint(0, 9))]
        assert Solution().maxProfit(prices) == brute_max_profit(prices)
