# ---
# id: lc.find-minimum-in-rotated-sorted-array
# title: Find Minimum In Rotated Sorted Array
# kind: problem
# topics: [array, searching]
# patterns: [binary-search]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 153, slug: find-minimum-in-rotated-sorted-array}
# related: [lc.search-in-rotated-sorted-array]
# complexity: {time: "O(log n)", space: "O(1)"}
# prompt: A non-empty ascending list of distinct integers was rotated: some suffix
#   (possibly empty) was moved to the front. Find its smallest value in O(log n).
# notes: Compare mid with the right end: nums[mid] > nums[hi] means the drop is to the
#   right of mid, so lo = mid + 1; otherwise mid itself may be the minimum, so
#   hi = mid. Comparing with the left end fails on an unrotated list.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def findMin(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        lo, hi = 0, len(nums) - 1
        while lo < hi:
            mid = (lo + hi) // 2
            if nums[mid] > nums[hi]:  # @blank
                lo = mid + 1
            else:
                hi = mid  # @blank
        return nums[lo]


# @type-end


# @tests
def brute_find_min(nums):
    best = nums[0]
    for x in nums:
        if x < best:
            best = x
    return best


def test_rotated():
    s = Solution()
    assert s.findMin([8, 10, 14, -2, 3, 5]) == -2
    assert s.findMin([6, 1, 2, 3, 4, 5]) == 1
    assert s.findMin([2, 3, 4, 5, 6, 1]) == 1
    assert s.findMin([9, 4]) == 4


def test_not_rotated_and_small():
    s = Solution()
    assert s.findMin([1, 2, 3, 4, 5]) == 1
    assert s.findMin([4, 9]) == 4
    assert s.findMin([7]) == 7
    assert s.findMin([-5, -1, 0]) == -5


def test_random_against_brute():
    s = Solution()
    rng = random.Random(153)
    for _ in range(400):
        base = sorted(rng.sample(range(-20, 21), rng.randint(1, 10)))
        k = rng.randrange(len(base))
        nums = base[k:] + base[:k]
        assert s.findMin(nums) == brute_find_min(nums)
