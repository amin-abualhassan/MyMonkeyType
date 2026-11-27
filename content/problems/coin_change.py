# ---
# id: lc.coin-change
# title: Coin Change
# kind: problem
# topics: [dp, array]
# patterns: [knapsack, dp-1d]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 322, slug: coin-change}
# related: [pattern.dp.knapsack-unbounded, lc.coin-change-ii]
# complexity: {time: "O(amount * len(coins))", space: "O(amount)"}
# prompt: You have coins of several denominations and an unlimited supply of each.
#   Return the fewest coins whose values add up to amount exactly, or -1 when no mix
#   of coins can reach it.
# notes: dp[a] is the fewest coins for a, with dp[0] = 0 and infinity elsewhere; the
#   last coin used is any coin <= a, so dp[a] = min(dp[a - coin] + 1). Greedy (take
#   the biggest coin first) fails, e.g. coins 1, 3, 4 for 6.
# ---
import random
from itertools import product
from typing import List


# @prefill-start
class Solution:
    def coinChange(self, coins: List[int], amount: int) -> int:
        # @prefill-end
        # @type-start
        dp = [0] + [float("inf")] * amount
        for a in range(1, amount + 1):
            for coin in coins:
                if coin <= a:
                    dp[a] = min(dp[a], dp[a - coin] + 1)  # @blank
        return dp[amount] if dp[amount] != float("inf") else -1


# @type-end


# @tests
def brute_coins(coins, amount):
    best = -1
    for counts in product(*[range(amount // c + 1) for c in coins]):
        if sum(k * c for k, c in zip(counts, coins)) == amount:
            if best == -1 or sum(counts) < best:
                best = sum(counts)
    return best


def test_examples():
    s = Solution()
    assert s.coinChange([5, 2], 11) == 4
    assert s.coinChange([1, 3, 4], 6) == 2
    assert s.coinChange([9, 6, 5, 1], 11) == 2
    assert s.coinChange([7], 14) == 2


def test_edges():
    s = Solution()
    assert s.coinChange([3, 5], 0) == 0
    assert s.coinChange([4], 6) == -1
    assert s.coinChange([3, 8], 1) == -1
    assert s.coinChange([4, 6], 10) == 2


def test_random_against_brute():
    s = Solution()
    rng = random.Random(322)
    for _ in range(300):
        coins = rng.sample(range(1, 9), rng.randint(1, 3))
        amount = rng.randint(0, 18)
        assert s.coinChange(coins, amount) == brute_coins(coins, amount)
