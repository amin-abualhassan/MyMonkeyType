# ---
# id: pattern.dp.state-machine-stock
# title: State-machine DP (stock trading with at most k transactions)
# kind: pattern
# topics: [dp, array]
# patterns: [state-machine-dp, dp-1d]
# structures: [array]
# difficulty: hard
# sources: [core]
# tags: [buy-sell-stock]
# complexity: {time: "O(n · k)", space: "O(k)"}
# prompt: prices[i] is a share's price on day i. Holding at most one share at a
#   time, buy and later sell at most k times (k >= 0). Return the largest total
#   profit.
# notes: Two states per transaction count j. hold[j] is the best balance while
#   owning a share bought in the j-th transaction; free[j] the best balance with no
#   share after at most j sales. Buying moves free[j - 1] to hold[j], selling moves
#   hold[j] to free[j]. Start hold at -inf, free at 0.
# related: [pattern.dp.non-adjacent-sum]
# ---
import random
from itertools import combinations


# @type-start
def max_profit(k: int, prices: list[int]) -> int:
    hold = [-float("inf")] * (k + 1)
    free = [0] * (k + 1)
    for price in prices:
        for j in range(1, k + 1):
            hold[j] = max(hold[j], free[j - 1] - price)  # @blank
            free[j] = max(free[j], hold[j] + price)  # @blank
    return free[k]


# @type-end


# @tests
def brute_max_profit(k, prices):
    best = 0
    for size in range(2, 2 * k + 1, 2):
        for days in combinations(range(len(prices)), size):
            profit = sum(
                prices[days[i + 1]] - prices[days[i]] for i in range(0, size, 2)
            )
            best = max(best, profit)
    return best


def test_more_transactions_help():
    prices = [5, 1, 4, 2, 8, 3, 6]
    assert max_profit(1, prices) == 7
    assert max_profit(2, prices) == 10
    assert max_profit(3, prices) == 12
    assert max_profit(10, prices) == 12


def test_edge_cases():
    assert max_profit(0, [1, 5, 9]) == 0
    assert max_profit(3, []) == 0
    assert max_profit(2, [4]) == 0
    assert max_profit(2, [9, 7, 4, 1]) == 0


def test_rising_prices_need_one_trade():
    assert max_profit(1, [1, 2, 3, 4, 5]) == 4
    assert max_profit(4, [1, 2, 3, 4, 5]) == 4


def test_matches_brute_force():
    rng = random.Random(119)
    for _ in range(300):
        prices = [rng.randint(0, 12) for _ in range(rng.randint(0, 8))]
        k = rng.randint(0, 4)
        assert max_profit(k, prices) == brute_max_profit(k, prices)
