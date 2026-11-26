# ---
# id: lc.median-of-two-sorted-arrays
# title: Median of Two Sorted Arrays
# kind: problem
# topics: [array, searching, median]
# patterns: [binary-search, divide-and-conquer]
# structures: [array]
# difficulty: hard
# sources: [neetcode-150]
# leetcode: {id: 4, slug: median-of-two-sorted-arrays}
# complexity: {time: "O(log(min(m, n)))", space: "O(1)"}
# prompt: nums1 and nums2 are both sorted in ascending order (one of them may be
#   empty, but not both). Return the median of all their values taken together in
#   O(log(m + n)) time, so merging them is not allowed.
# notes: Binary search how many items the shorter array gives to the left half; the
#   split is right when a_left <= b_right and b_left <= a_right. Use -inf and inf for
#   positions past either end.
# ---
import statistics
from random import Random
from typing import List


# @prefill-start
class Solution:
    def findMedianSortedArrays(self, nums1: List[int], nums2: List[int]) -> float:
        # @prefill-end
        # @type-start
        a, b = nums1, nums2
        if len(a) > len(b):
            a, b = b, a
        total = len(a) + len(b)
        half = total // 2
        lo, hi = 0, len(a)
        while lo <= hi:
            i = (lo + hi) // 2
            j = half - i
            a_left = a[i - 1] if i > 0 else -float("inf")
            a_right = a[i] if i < len(a) else float("inf")
            b_left = b[j - 1] if j > 0 else -float("inf")
            b_right = b[j] if j < len(b) else float("inf")
            if a_left <= b_right and b_left <= a_right:
                if total % 2:
                    return min(a_right, b_right)
                return (max(a_left, b_left) + min(a_right, b_right)) / 2
            if a_left > b_right:
                hi = i - 1
            else:
                lo = i + 1


# @type-end


# @tests
def test_odd_and_even_totals():
    s = Solution()
    assert s.findMedianSortedArrays([1, 4, 9], [2, 3]) == 3
    assert s.findMedianSortedArrays([5, 6], [1, 2]) == 3.5
    assert s.findMedianSortedArrays([-5, -1], [-3]) == -3
    assert s.findMedianSortedArrays([2, 2, 2], [2, 2]) == 2


def test_empty_and_uneven():
    s = Solution()
    assert s.findMedianSortedArrays([], [7]) == 7
    assert s.findMedianSortedArrays([10, 20], []) == 15
    assert s.findMedianSortedArrays([1, 2, 3, 4, 5, 6, 7, 8], [100]) == 5
    assert s.findMedianSortedArrays([100], [1, 2, 3, 4, 5, 6, 7, 8]) == 5
    assert s.findMedianSortedArrays([0], [0]) == 0


def test_agrees_with_sorting():
    s = Solution()
    rng = Random(4)
    for _ in range(500):
        a = sorted(rng.randint(-20, 20) for _ in range(rng.randint(0, 8)))
        b = sorted(rng.randint(-20, 20) for _ in range(rng.randint(0, 8)))
        if a or b:
            assert s.findMedianSortedArrays(a, b) == statistics.median(a + b)
