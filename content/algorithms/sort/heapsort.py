# ---
# id: algo.sort.heapsort
# title: Heapsort (in place, sift-down)
# kind: algorithm
# topics: [sorting, heap, array]
# patterns: [in-place]
# structures: [heap, array]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(n log n)", space: "O(1)"}
# prompt: Sort a list of integers in place with heapsort, without the heapq module.
# notes: Build a max-heap by sifting down from n // 2 - 1 to 0, then repeatedly
#   swap the root to the end and sift down the shrunken heap. Children of i are
#   2i + 1 and 2i + 2.
# related: [algo.sort.quicksort]
# ---
import random


# @type-start
def heapsort(nums: list[int]) -> None:
    def sift_down(i: int, size: int) -> None:
        while True:
            largest = i
            l, r = 2 * i + 1, 2 * i + 2
            if l < size and nums[l] > nums[largest]:
                largest = l
            if r < size and nums[r] > nums[largest]:
                largest = r
            if largest == i:
                return
            nums[i], nums[largest] = nums[largest], nums[i]
            i = largest

    n = len(nums)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(i, n)
    for end in range(n - 1, 0, -1):
        nums[0], nums[end] = nums[end], nums[0]
        sift_down(0, end)


# @type-end


# @tests
def sorted_copy(nums):
    out = nums[:]
    heapsort(out)
    return out


def test_heapsort():
    assert sorted_copy([5, 2, 9, 1, 5, 6]) == [1, 2, 5, 5, 6, 9]
    assert sorted_copy([3, -1, 0, -7]) == [-7, -1, 0, 3]


def test_edge_cases():
    assert sorted_copy([]) == []
    assert sorted_copy([4]) == [4]
    assert sorted_copy([2, 1]) == [1, 2]
    assert sorted_copy([7, 7, 7]) == [7, 7, 7]


def test_in_place_and_random():
    nums = [3, 1, 2]
    assert heapsort(nums) is None
    assert nums == [1, 2, 3]
    rng = random.Random(9)
    for _ in range(200):
        nums = [rng.randint(-50, 50) for _ in range(rng.randint(0, 30))]
        assert sorted_copy(nums) == sorted(nums)
