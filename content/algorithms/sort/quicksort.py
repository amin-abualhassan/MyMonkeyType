# ---
# id: algo.sort.quicksort
# title: Quicksort (in place, Lomuto partition)
# kind: algorithm
# topics: [sorting, recursion, array]
# patterns: [divide-and-conquer, in-place, recursion]
# structures: [array]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(n log n) average, O(n^2) worst", space: "O(log n) average"}
# prompt: Sort a list of integers in place with quicksort.
# notes: Swap a random pivot to the end, move everything smaller to the front, then
#   drop the pivot at i; it is now final. Many equal keys still make Lomuto
#   quadratic (three-way partition fixes that).
# related: [algo.search.quickselect, algo.sort.merge-sort]
# ---
import random


# @type-start
def quicksort(nums: list[int]) -> None:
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

    def sort(lo: int, hi: int) -> None:
        if lo >= hi:
            return
        p = partition(lo, hi)
        sort(lo, p - 1)
        sort(p + 1, hi)

    sort(0, len(nums) - 1)


# @type-end


# @tests
def sorted_copy(nums):
    out = nums[:]
    quicksort(out)
    return out


def test_quicksort():
    assert sorted_copy([5, 2, 9, 1, 5, 6]) == [1, 2, 5, 5, 6, 9]
    assert sorted_copy([3, -1, 0, -7]) == [-7, -1, 0, 3]


def test_edge_cases():
    assert sorted_copy([]) == []
    assert sorted_copy([4]) == [4]
    assert sorted_copy([2, 2, 2]) == [2, 2, 2]
    assert sorted_copy([5, 4, 3, 2, 1]) == [1, 2, 3, 4, 5]


def test_in_place_and_random():
    nums = [3, 1, 2]
    assert quicksort(nums) is None
    assert nums == [1, 2, 3]
    rng = random.Random(11)
    for _ in range(200):
        nums = [rng.randint(-50, 50) for _ in range(rng.randint(0, 30))]
        assert sorted_copy(nums) == sorted(nums)
