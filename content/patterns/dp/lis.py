# ---
# id: pattern.dp.lis
# title: Longest increasing subsequence (tails + bisect, O(n log n))
# kind: pattern
# topics: [dp, array, searching]
# patterns: [dp-1d, binary-search]
# structures: [array]
# difficulty: medium
# sources: [core]
# tags: [lis, patience-sorting]
# complexity: {time: "O(n log n)", space: "O(n)"}
# prompt: Return the length of the longest strictly increasing subsequence of nums
#   (elements in order, not necessarily adjacent).
# notes: tails[i] is the smallest possible last value of an increasing subsequence
#   of length i + 1. For each x, bisect_left finds the first tail >= x and replaces
#   it, or x extends the longest one. bisect_right allows equal values. O(n^2) form:
#   dp[i] = 1 + max(dp[j] for j < i if nums[j] < nums[i]).
# ---
import random
from bisect import bisect_left


# @type-start
def length_of_lis(nums: list[int]) -> int:
    tails = []
    for x in nums:
        i = bisect_left(tails, x)
        if i == len(tails):
            tails.append(x)
        else:
            tails[i] = x
    return len(tails)


# @type-end


# @tests
def quadratic(nums):
    dp = [1] * len(nums)
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp, default=0)


def test_length_of_lis():
    assert length_of_lis([3, 10, 2, 1, 20, 4, 6, 7]) == 4
    assert length_of_lis([1, 2, 3, 4]) == 4
    assert length_of_lis([4, 3, 2, 1]) == 1


def test_edges():
    assert length_of_lis([]) == 0
    assert length_of_lis([3]) == 1
    assert length_of_lis([5, 5, 5]) == 1
    assert length_of_lis([2, 2, 3, 3, 4]) == 3


def test_matches_quadratic():
    rng = random.Random(53)
    for _ in range(300):
        nums = [rng.randint(-5, 5) for _ in range(rng.randint(0, 12))]
        assert length_of_lis(nums) == quadratic(nums)
