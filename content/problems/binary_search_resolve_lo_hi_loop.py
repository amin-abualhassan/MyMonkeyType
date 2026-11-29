# ---
# id: lc.binary-search.resolve-lo-hi-loop
# title: "Binary Search (re-solve: lo/hi loop)"
# kind: problem
# topics: [array, searching]
# patterns: [binary-search]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150, grind-75]
# leetcode: {id: 704, slug: binary-search}
# complexity: {time: "O(log n)", space: "O(1)"}
# variant_of: lc.binary-search
# drill_type: resolve
# recall: true
# requires: [While]
# prompt: Re-solve Binary Search from a blank editor, in this style - an inclusive
#   lo/hi window, a loop while lo <= hi, and moves that skip mid on both sides.
# notes: The inclusive window needs lo <= hi so a one-element window is still checked,
#   and mid + 1 / mid - 1 so the window always shrinks; O(log n) time, O(1) space.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def search(self, nums: List[int], target: int) -> int:
        # @prefill-end
        # @type-start
        lo, hi = 0, len(nums) - 1
        while lo <= hi:  # @blank
            mid = (lo + hi) // 2
            if nums[mid] == target:
                return mid
            if nums[mid] < target:
                lo = mid + 1
            else:
                hi = mid - 1
        return -1


# @type-end


# @tests
def brute_search(nums, target):
    return nums.index(target) if target in nums else -1


def test_ends_and_middle():
    s = Solution()
    nums = [-9, -4, 0, 3, 11, 20]
    assert s.search(nums, -9) == 0
    assert s.search(nums, 20) == 5
    assert s.search(nums, 3) == 3


def test_absent_and_tiny():
    s = Solution()
    assert s.search([], 0) == -1
    assert s.search([4], 4) == 0
    assert s.search([4], 9) == -1
    assert s.search([1, 3], 2) == -1
    assert s.search([1, 3], 3) == 1


def test_random_against_brute():
    rng = random.Random(7041)
    for _ in range(300):
        nums = sorted(rng.sample(range(-12, 13), rng.randint(0, 9)))
        target = rng.randint(-14, 14)
        assert Solution().search(nums, target) == brute_search(nums, target)
