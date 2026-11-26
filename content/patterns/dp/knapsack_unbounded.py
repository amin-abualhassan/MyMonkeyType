# ---
# id: pattern.dp.knapsack-unbounded
# title: Unbounded knapsack (fewest coins for an amount)
# kind: pattern
# topics: [dp, array]
# patterns: [knapsack, dp-1d]
# structures: [array]
# difficulty: medium
# sources: [core]
# tags: [coin-change]
# complexity: {time: "O(len(coins) · amount)", space: "O(amount)"}
# prompt: Each coin value can be used any number of times. Return the fewest coins
#   that add up to amount, or -1 if no combination does.
# notes: dp[a] is the fewest coins for a, starting from dp[0] = 0 and inf elsewhere.
#   For each coin, sweep a upwards from coin, so dp[a - coin] may already use this
#   coin again; that reuse is what makes it unbounded (0/1 sweeps downwards).
# related: [pattern.dp.knapsack-01]
# ---
import random
from functools import cache


# @type-start
def min_coins(coins: list[int], amount: int) -> int:
    dp = [float("inf")] * (amount + 1)
    dp[0] = 0
    for coin in coins:
        for a in range(coin, amount + 1):
            dp[a] = min(dp[a], dp[a - coin] + 1)
    return dp[amount] if dp[amount] != float("inf") else -1


# @type-end


# @tests
def brute_force(coins, amount):
    @cache
    def best(a):
        if a == 0:
            return 0
        options = [best(a - c) + 1 for c in coins if c <= a]
        return min(options, default=float("inf"))

    res = best(amount)
    return res if res != float("inf") else -1


def test_min_coins():
    assert min_coins([1, 3, 4], 6) == 2
    assert min_coins([2, 5], 11) == 4
    assert min_coins([1], 4) == 4


def test_no_solution():
    assert min_coins([3], 5) == -1
    assert min_coins([], 5) == -1
    assert min_coins([4, 6], 7) == -1


def test_edges():
    assert min_coins([3, 7], 0) == 0
    assert min_coins([5], 5) == 1


def test_matches_brute_force():
    rng = random.Random(47)
    for _ in range(200):
        coins = rng.sample(range(1, 12), rng.randint(1, 4))
        amount = rng.randint(0, 30)
        assert min_coins(coins, amount) == brute_force(tuple(coins), amount)
