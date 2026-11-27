# ---
# id: lc.search-in-rotated-sorted-array
# title: Search In Rotated Sorted Array
# kind: problem
# topics: [array, searching]
# patterns: [binary-search]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 33, slug: search-in-rotated-sorted-array}
# related: [lc.find-minimum-in-rotated-sorted-array, lc.binary-search]
# complexity: {time: "O(log n)", space: "O(1)"}
# prompt: An ascending list of distinct integers has been rotated at an unknown point
#   (its tail moved to the front). Return the index of a target value, or -1 if it
#   is not there, in O(log n) time.
# notes: At least one half around mid is sorted; nums[lo] <= nums[mid] says it is the
#   left one (<= covers lo == mid). Check whether the target lies inside the sorted
#   half's range and discard the other half accordingly.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def search(self, nums: List[int], target: int) -> int:
        # @prefill-end
        # @type-start
        lo, hi = 0, len(nums) - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if nums[mid] == target:
                return mid
            if nums[lo] <= nums[mid]:  # @blank
                if nums[lo] <= target < nums[mid]:  # @blank
                    hi = mid - 1
                else:
                    lo = mid + 1
            else:
                if nums[mid] < target <= nums[hi]:  # @blank
                    lo = mid + 1
                else:
                    hi = mid - 1
        return -1


# @type-end


# @tests
def brute_search(nums, target):
    return nums.index(target) if target in nums else -1


def test_found():
    s = Solution()
    nums = [12, 15, 19, 2, 5, 7, 9]
    assert s.search(nums, 2) == 3
    assert s.search(nums, 12) == 0
    assert s.search(nums, 9) == 6
    assert s.search(nums, 19) == 2
    assert s.search([3, 1], 1) == 1


def test_missing_and_edges():
    s = Solution()
    assert s.search([12, 15, 19, 2, 5, 7, 9], 10) == -1
    assert s.search([12, 15, 19, 2, 5, 7, 9], 1) == -1
    assert s.search([5], 5) == 0
    assert s.search([5], 2) == -1
    assert s.search([1, 3, 6, 8], 6) == 2
    assert s.search([], 4) == -1


def test_random_against_brute():
    s = Solution()
    rng = random.Random(33)
    for _ in range(500):
        base = sorted(rng.sample(range(-20, 21), rng.randint(1, 10)))
        k = rng.randrange(len(base))
        nums = base[k:] + base[:k]
        target = rng.randint(-22, 22)
        assert s.search(nums, target) == brute_search(nums, target)
