# ---
# id: algo.search.binary-search-bounds
# title: Binary search lower and upper bound
# kind: algorithm
# topics: [searching, array]
# patterns: [binary-search]
# structures: [array]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(log n)", space: "O(1)"}
# notes: Half-open range lo, hi = 0, len(nums) with while lo < hi and hi = mid; the
#   answer is lo, which can be len(nums). The two differ only in < versus <=.
# items:
#   - id: lower-bound
#     title: Lower bound (first index with nums[i] >= target)
#     prompt: Given a sorted list and a target, return the first index whose value
#       is at least target (len(nums) if none), like bisect_left.
#   - id: upper-bound
#     title: Upper bound (first index with nums[i] > target)
#     prompt: Given a sorted list and a target, return the first index whose value
#       is greater than target (len(nums) if none), like bisect_right.
# ---
import bisect
import random


# @item lower-bound
def lower_bound(nums: list[int], target: int) -> int:
    lo, hi = 0, len(nums)
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo


# @item upper-bound
def upper_bound(nums: list[int], target: int) -> int:
    lo, hi = 0, len(nums)
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] <= target:
            lo = mid + 1
        else:
            hi = mid
    return lo


# @tests
def test_lower_bound():
    nums = [1, 3, 3, 3, 7, 9]
    assert lower_bound(nums, 3) == 1
    assert lower_bound(nums, 0) == 0
    assert lower_bound(nums, 10) == 6
    assert lower_bound([], 5) == 0


def test_upper_bound():
    nums = [1, 3, 3, 3, 7, 9]
    assert upper_bound(nums, 3) == 4
    assert upper_bound(nums, 9) == 6
    assert upper_bound(nums, 0) == 0
    assert upper_bound([], 5) == 0


def test_count_with_both():
    nums = [2, 2, 2, 2]
    assert upper_bound(nums, 2) - lower_bound(nums, 2) == 4
    assert upper_bound(nums, 5) - lower_bound(nums, 5) == 0


def test_matches_bisect():
    rng = random.Random(7)
    for _ in range(300):
        nums = sorted(rng.randint(-5, 5) for _ in range(rng.randint(0, 12)))
        target = rng.randint(-7, 7)
        assert lower_bound(nums, target) == bisect.bisect_left(nums, target)
        assert upper_bound(nums, target) == bisect.bisect_right(nums, target)
