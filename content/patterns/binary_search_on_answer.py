# ---
# id: pattern.binary-search-on-answer
# title: Binary search on the answer (smallest capacity that works)
# kind: pattern
# topics: [searching, array]
# patterns: [binary-search-on-answer, greedy]
# structures: [array]
# difficulty: medium
# sources: [core]
# tags: [feasible, ship-within-days, min-eating-speed, split-array-largest-sum]
# complexity: {time: "O(n log(sum - max))", space: "O(1)"}
# prompt: Loads must go out in the given order, one contiguous run per day, and a
#   day's total may not exceed the capacity. Return the smallest capacity that moves
#   every load within the given number of days (weights is non-empty).
# notes: Use it when the answer is a number in a known range and feasible(x) flips
#   from False to True exactly once. Search lo..hi for the first True: hi = mid when
#   mid works, lo = mid + 1 when it doesn't, loop while lo < hi, return lo.
# ---
import random
from itertools import combinations


# @type-start
def min_capacity(weights: list[int], days: int) -> int:
    def feasible(cap: int) -> bool:
        need, load = 1, 0
        for w in weights:
            load += w
            if load > cap:
                need += 1
                load = w
        return need <= days

    lo, hi = max(weights), sum(weights)
    while lo < hi:
        mid = (lo + hi) // 2
        if feasible(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo


# @type-end


# @tests
def brute_force(weights, days):
    n = len(weights)
    best = sum(weights)
    for parts in range(1, min(days, n) + 1):
        for cuts in combinations(range(1, n), parts - 1):
            bounds = [0, *cuts, n]
            largest = max(sum(weights[a:b]) for a, b in zip(bounds, bounds[1:]))
            best = min(best, largest)
    return best


def test_min_capacity():
    assert min_capacity([5, 1, 4, 2, 3], 2) == 9
    assert min_capacity([6, 3, 8, 2, 7], 2) == 17
    assert min_capacity([4, 1, 1, 4], 3) == 4


def test_edges():
    assert min_capacity([6], 1) == 6
    assert min_capacity([2, 2, 2, 2], 1) == 8
    assert min_capacity([2, 2, 2, 2], 4) == 2
    assert min_capacity([3, 9, 1], 10) == 9


def test_matches_brute_force():
    rng = random.Random(19)
    for _ in range(200):
        weights = [rng.randint(1, 9) for _ in range(rng.randint(1, 8))]
        days = rng.randint(1, 9)
        assert min_capacity(weights, days) == brute_force(weights, days)
