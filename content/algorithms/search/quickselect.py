# ---
# id: algo.search.quickselect
# title: Quickselect (k-th smallest)
# kind: algorithm
# topics: [searching, sorting, array]
# patterns: [quickselect, divide-and-conquer, in-place]
# structures: [array]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(n) average, O(n^2) worst", space: "O(1)"}
# prompt: Return the k-th smallest value of nums (k is 1-based). You may reorder
#   nums in place.
# notes: Same Lomuto partition as quicksort, but keep only the side that holds
#   index k - 1. Pick a random pivot, or sorted input makes it quadratic.
# related: [algo.sort.quicksort]
# ---
import random


# @type-start
def quickselect(nums: list[int], k: int) -> int:
    def partition(lo: int, hi: int) -> int:
        p = random.randint(lo, hi)
        nums[p], nums[hi] = nums[hi], nums[p]
        pivot = nums[hi]
        i = lo
        for j in range(lo, hi):
            if nums[j] < pivot:
                nums[i], nums[j] = nums[j], nums[i]
                i += 1
        nums[i], nums[hi] = nums[hi], nums[i]
        return i

    target = k - 1
    lo, hi = 0, len(nums) - 1
    while True:
        p = partition(lo, hi)
        if p == target:
            return nums[p]
        if p < target:
            lo = p + 1
        else:
            hi = p - 1


# @type-end


# @tests
def test_kth_smallest():
    nums = [7, 2, 9, 4, 1, 8]
    assert quickselect(nums[:], 3) == 4
    assert quickselect(nums[:], 1) == 1
    assert quickselect(nums[:], 6) == 9


def test_single_duplicates_negatives():
    assert quickselect([5], 1) == 5
    assert quickselect([3, 3, 3, 3], 2) == 3
    assert quickselect([-1, -5, 0, -5, 2], 2) == -5
    assert quickselect([-1, -5, 0, -5, 2], 3) == -1


def test_matches_sorted():
    rng = random.Random(3)
    for _ in range(200):
        nums = [rng.randint(-20, 20) for _ in range(rng.randint(1, 15))]
        k = rng.randint(1, len(nums))
        assert quickselect(nums[:], k) == sorted(nums)[k - 1]
