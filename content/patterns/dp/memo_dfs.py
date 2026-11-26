# ---
# id: pattern.dp.memo-dfs
# title: Memoised DFS with @cache (count +/- sign choices)
# kind: pattern
# topics: [dp, recursion]
# patterns: [memoization, dfs]
# difficulty: medium
# sources: [core]
# tags: [top-down, target-sum]
# complexity: {time: "O(n · S) for S distinct running totals", space: "O(n · S)"}
# prompt: Put a + or - in front of every number in nums. Return how many of these
#   sign choices make the expression equal target.
# notes: Name the state (index, running total), write the base case first, then
#   return the combination of the choices; @cache turns the exponential recursion
#   into one call per state. Good when a bottom-up table would be awkward, e.g.
#   negative totals.
# related: [pattern.dp.non-adjacent-sum]
# ---
import math
import random
from functools import cache
from itertools import product


# @type-start
def count_sign_ways(nums: list[int], target: int) -> int:
    @cache
    def dfs(i: int, total: int) -> int:
        if i == len(nums):
            return 1 if total == target else 0
        return dfs(i + 1, total + nums[i]) + dfs(i + 1, total - nums[i])

    return dfs(0, 0)


# @type-end


# @tests
def brute_force(nums, target):
    count = 0
    for signs in product([1, -1], repeat=len(nums)):
        if sum(s * x for s, x in zip(signs, nums)) == target:
            count += 1
    return count


def test_count_sign_ways():
    assert count_sign_ways([1, 1, 1], 1) == 3
    assert count_sign_ways([2, 3], 1) == 1
    assert count_sign_ways([4, 2, 2], 0) == 2


def test_edges():
    assert count_sign_ways([], 0) == 1
    assert count_sign_ways([], 1) == 0
    assert count_sign_ways([2], 3) == 0
    assert count_sign_ways([0, 0], 0) == 4


def test_matches_brute_force():
    rng = random.Random(61)
    for _ in range(150):
        nums = [rng.randint(0, 5) for _ in range(rng.randint(0, 9))]
        target = rng.randint(-8, 8)
        assert count_sign_ways(nums, target) == brute_force(nums, target)


def test_long_input_is_fast():
    nums = [1] * 200
    assert count_sign_ways(nums, 0) == math.comb(200, 100)
