# ---
# id: pattern.two-pointers-opposite
# title: Two pointers from both ends (pair sum in a sorted list)
# kind: pattern
# topics: [array]
# patterns: [two-pointers]
# structures: [array]
# difficulty: easy
# sources: [core]
# tags: [two-sum-sorted]
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: nums is sorted ascending. Return indices (i, j), i < j, of two numbers that
#   add up to target, or None if no such pair exists.
# notes: Start l at the left end and r at the right end. A sum that is too small can
#   only grow by moving l right; one that is too big can only shrink by moving r
#   left. Every step discards one element for good, so the scan is linear.
# related: [pattern.two-pointers-same-direction]
# ---
import random


# @type-start
def pair_with_sum(nums: list[int], target: int) -> tuple[int, int] | None:
    l, r = 0, len(nums) - 1
    while l < r:
        total = nums[l] + nums[r]
        if total == target:
            return l, r
        elif total < target:
            l += 1
        else:
            r -= 1
    return None


# @type-end


# @tests
def test_pair_with_sum():
    assert pair_with_sum([-3, 0, 2, 5, 8], 7) == (2, 3)
    assert pair_with_sum([1, 3, 4, 6, 9], 10) == (0, 4)
    assert pair_with_sum([2, 2, 3], 4) == (0, 1)


def test_no_pair():
    assert pair_with_sum([], 1) is None
    assert pair_with_sum([5], 10) is None
    assert pair_with_sum([1, 2, 4], 10) is None
    assert pair_with_sum([1, 2, 4], 2) is None


def test_matches_brute_force():
    rng = random.Random(3)
    for _ in range(300):
        nums = sorted(rng.randint(-8, 8) for _ in range(rng.randint(0, 9)))
        target = rng.randint(-12, 12)
        n = len(nums)
        exists = any(
            nums[i] + nums[j] == target for i in range(n) for j in range(i + 1, n)
        )
        got = pair_with_sum(nums, target)
        if exists:
            i, j = got
            assert i < j and nums[i] + nums[j] == target
        else:
            assert got is None
