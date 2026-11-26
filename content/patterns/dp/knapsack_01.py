# ---
# id: pattern.dp.knapsack-01
# title: 0/1 knapsack (1-D table, capacity downwards)
# kind: pattern
# topics: [dp, array]
# patterns: [knapsack, dp-1d]
# structures: [array]
# difficulty: medium
# sources: [core]
# tags: [subset-sum, partition-equal-subset-sum]
# complexity: {time: "O(n · capacity)", space: "O(capacity)"}
# prompt: Item i weighs weights[i] and is worth values[i]; each item can be packed at
#   most once. Return the largest total value whose total weight fits in capacity.
# notes: dp[cap] is the best value within weight cap using the items seen so far. Go
#   through cap from high to low, so dp[cap - w] still means "without this item" and
#   no item is counted twice. Looping upwards turns it into the unbounded knapsack.
# related: [pattern.dp.knapsack-unbounded]
# ---
import random
from itertools import product


# @type-start
def knapsack(weights: list[int], values: list[int], capacity: int) -> int:
    dp = [0] * (capacity + 1)
    for w, v in zip(weights, values):
        for cap in range(capacity, w - 1, -1):
            dp[cap] = max(dp[cap], dp[cap - w] + v)
    return dp[capacity]


# @type-end


# @tests
def brute_force(weights, values, capacity):
    best = 0
    for pick in product([0, 1], repeat=len(weights)):
        if sum(w for w, p in zip(weights, pick) if p) <= capacity:
            best = max(best, sum(v for v, p in zip(values, pick) if p))
    return best


def test_knapsack():
    assert knapsack([1, 3, 4, 5], [1, 4, 5, 7], 7) == 9
    assert knapsack([5, 4, 3], [10, 7, 7], 7) == 14


def test_each_item_once():
    assert knapsack([2], [3], 10) == 3
    assert knapsack([1, 1], [5, 5], 5) == 10


def test_edges():
    assert knapsack([], [], 5) == 0
    assert knapsack([3, 2], [4, 9], 0) == 0
    assert knapsack([6], [100], 5) == 0


def test_matches_brute_force():
    rng = random.Random(43)
    for _ in range(200):
        n = rng.randint(0, 8)
        weights = [rng.randint(1, 6) for _ in range(n)]
        values = [rng.randint(0, 9) for _ in range(n)]
        capacity = rng.randint(0, 15)
        expected = brute_force(weights, values, capacity)
        assert knapsack(weights, values, capacity) == expected
