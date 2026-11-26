# ---
# id: pattern.sliding-window-fixed
# title: Sliding window, fixed size (max sum of k in a row)
# kind: pattern
# topics: [array]
# patterns: [sliding-window]
# structures: [array]
# difficulty: easy
# sources: [core]
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: Return the largest sum of k consecutive numbers in nums
#   (1 <= k <= len(nums)).
# notes: Use it when every window has the same length k. Sum the first window once,
#   then slide: add the number entering on the right, subtract the one leaving on
#   the left (nums[r - k]), so each step costs O(1).
# related: [pattern.sliding-window-variable]
# ---
import random


# @type-start
def max_window_sum(nums: list[int], k: int) -> int:
    window = sum(nums[:k])
    res = window
    for r in range(k, len(nums)):
        window += nums[r] - nums[r - k]
        res = max(res, window)
    return res


# @type-end


# @tests
def test_max_window_sum():
    assert max_window_sum([2, 1, 5, 1, 3, 2], 3) == 9
    assert max_window_sum([4, -1, 2, 7, -3], 2) == 9
    assert max_window_sum([6, 0, 0, 0, 5], 2) == 6


def test_edges():
    assert max_window_sum([5], 1) == 5
    assert max_window_sum([1, 2, 3], 3) == 6
    assert max_window_sum([-4, -2, -7], 1) == -2
    assert max_window_sum([3, 3, 3, 3], 2) == 6


def test_matches_brute_force():
    rng = random.Random(7)
    for _ in range(200):
        nums = [rng.randint(-9, 9) for _ in range(rng.randint(1, 12))]
        k = rng.randint(1, len(nums))
        expected = max(sum(nums[i : i + k]) for i in range(len(nums) - k + 1))
        assert max_window_sum(nums, k) == expected
