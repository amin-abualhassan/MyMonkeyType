# ---
# id: lc.coin-change-ii
# title: Coin Change II
# kind: problem
# topics: [dp, array, combinatorics]
# patterns: [knapsack, dp-1d]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 518, slug: coin-change-ii}
# related: [lc.coin-change, pattern.dp.knapsack-unbounded]
# complexity: {time: "O(amount * len(coins))", space: "O(amount)"}
# prompt: With an unlimited supply of every coin value in coins, count the different
#   collections of coins that add up to amount. Collections that only differ in order
#   are the same; amount 0 has exactly one, the empty collection.
# notes: Put the coin loop outside: each coin is added to the table once, so every
#   collection is counted in one fixed coin order. Looping amounts outside counts
#   orderings instead (1 + 2 and 2 + 1 twice).
# ---
import random
from itertools import product
from typing import List


# @prefill-start
class Solution:
    def change(self, amount: int, coins: List[int]) -> int:
        # @prefill-end
        # @type-start
        dp = [1] + [0] * amount
        for coin in coins:  # @blank
            for a in range(coin, amount + 1):
                dp[a] += dp[a - coin]  # @blank
        return dp[amount]


# @type-end


# @tests
def brute_change(amount, coins):
    ways = 0
    for counts in product(*[range(amount // c + 1) for c in coins]):
        if sum(k * c for k, c in zip(counts, coins)) == amount:
            ways += 1
    return ways


def test_examples():
    s = Solution()
    assert s.change(4, [1, 2]) == 3
    assert s.change(6, [1, 2, 3]) == 7
    assert s.change(12, [5, 3]) == 1
    assert s.change(8, [8]) == 1


def test_edges():
    s = Solution()
    assert s.change(0, [3]) == 1
    assert s.change(7, [2, 4]) == 0
    assert s.change(1, [2, 5]) == 0
    assert s.change(5, [1]) == 1


def test_random_against_brute():
    s = Solution()
    rng = random.Random(518)
    for _ in range(300):
        coins = rng.sample(range(1, 9), rng.randint(1, 3))
        amount = rng.randint(0, 18)
        assert s.change(amount, coins) == brute_change(amount, coins)
