# ---
# id: pattern.dp.non-adjacent-sum
# title: 1-D DP, take or skip (max sum with no two neighbours)
# kind: pattern
# topics: [dp, array]
# patterns: [dp-1d]
# structures: [array]
# difficulty: medium
# sources: [core]
# tags: [house-robber]
# complexity: {time: "O(n)", space: "O(n), O(1) with two variables"}
# prompt: nums holds non-negative values. Return the largest total of a selection in
#   which no two chosen values sit next to each other.
# notes: dp[i] is the best total using the first i values: skip value i - 1 and keep
#   dp[i - 1], or take it on top of dp[i - 2]. Only the last two entries are read, so
#   two rolling variables bring space down to O(1).
# related: [pattern.dp.memo-dfs]
# ---
import random
from itertools import product


# @type-start
def max_non_adjacent_sum(nums: list[int]) -> int:
    if not nums:
        return 0
    n = len(nums)
    dp = [0] * (n + 1)
    dp[1] = nums[0]
    for i in range(2, n + 1):
        dp[i] = max(dp[i - 1], dp[i - 2] + nums[i - 1])
    return dp[n]


# @type-end


# @tests
def brute_force(nums):
    best = 0
    for mask in product([0, 1], repeat=len(nums)):
        if any(mask[i] and mask[i + 1] for i in range(len(nums) - 1)):
            continue
        best = max(best, sum(x for x, m in zip(nums, mask) if m))
    return best


def test_max_non_adjacent_sum():
    assert max_non_adjacent_sum([5, 1, 1, 5]) == 10
    assert max_non_adjacent_sum([1, 9, 1]) == 9
    assert max_non_adjacent_sum([3, 2, 4, 8]) == 11


def test_edges():
    assert max_non_adjacent_sum([]) == 0
    assert max_non_adjacent_sum([7]) == 7
    assert max_non_adjacent_sum([4, 4, 4, 4]) == 8
    assert max_non_adjacent_sum([0, 0]) == 0


def test_matches_brute_force():
    rng = random.Random(37)
    for _ in range(200):
        nums = [rng.randint(0, 9) for _ in range(rng.randint(0, 10))]
        assert max_non_adjacent_sum(nums) == brute_force(nums)
