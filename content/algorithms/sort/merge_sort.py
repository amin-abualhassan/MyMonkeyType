# ---
# id: algo.sort.merge-sort
# title: Merge sort (top-down, stable)
# kind: algorithm
# topics: [sorting, recursion, array]
# patterns: [divide-and-conquer, two-pointers, recursion]
# structures: [array]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(n log n)", space: "O(n)"}
# prompt: Return a new sorted list with the values of nums, using merge sort.
# notes: Split at the middle, sort both halves, then merge with two pointers. Take
#   from the left half on ties (<=) to keep the sort stable, and append whatever
#   is left over at the end.
# related: [algo.sort.quicksort]
# ---
import random


# @type-start
def merge_sort(nums: list[int]) -> list[int]:
    if len(nums) <= 1:
        return nums
    mid = len(nums) // 2
    left = merge_sort(nums[:mid])
    right = merge_sort(nums[mid:])
    res = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            res.append(left[i])
            i += 1
        else:
            res.append(right[j])
            j += 1
    res.extend(left[i:])
    res.extend(right[j:])
    return res


# @type-end


# @tests
class Card:
    def __init__(self, rank, name):
        self.rank = rank
        self.name = name

    def __le__(self, other):
        return self.rank <= other.rank


def test_merge_sort():
    assert merge_sort([5, 2, 9, 1, 5, 6]) == [1, 2, 5, 5, 6, 9]
    assert merge_sort([3, -1, 0, -7]) == [-7, -1, 0, 3]
    assert merge_sort([]) == []
    assert merge_sort([4]) == [4]


def test_stable_on_ties():
    cards = [Card(2, "a"), Card(1, "b"), Card(2, "c"), Card(1, "d"), Card(2, "e")]
    assert [c.name for c in merge_sort(cards)] == ["b", "d", "a", "c", "e"]


def test_random():
    rng = random.Random(5)
    for _ in range(200):
        nums = [rng.randint(-50, 50) for _ in range(rng.randint(0, 30))]
        assert merge_sort(nums) == sorted(nums)
