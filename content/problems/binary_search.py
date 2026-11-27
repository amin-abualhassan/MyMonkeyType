# ---
# id: lc.binary-search
# title: Binary Search
# kind: problem
# topics: [array, searching]
# patterns: [binary-search]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150, grind-75]
# leetcode: {id: 704, slug: binary-search}
# related: [algo.search.binary-search-bounds]
# complexity: {time: "O(log n)", space: "O(1)"}
# prompt: A list of distinct integers is sorted ascending. Return the index of a
#   target value, or -1 when it is absent, using O(log n) comparisons.
# notes: With an inclusive window [lo, hi] the loop runs while lo <= hi and both
#   moves skip mid (lo = mid + 1, hi = mid - 1); otherwise a one-element window is
#   never checked or the loop never ends.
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
    for i, x in enumerate(nums):
        if x == target:
            return i
    return -1


def test_found():
    s = Solution()
    nums = [-7, -2, 0, 4, 8, 15, 23]
    assert s.search(nums, 8) == 4
    assert s.search(nums, -7) == 0
    assert s.search(nums, 23) == 6
    assert s.search([2, 5], 5) == 1


def test_missing_and_edges():
    s = Solution()
    assert s.search([-7, -2, 0, 4, 8], 3) == -1
    assert s.search([-7, -2, 0, 4, 8], -10) == -1
    assert s.search([-7, -2, 0, 4, 8], 99) == -1
    assert s.search([6], 6) == 0
    assert s.search([6], 5) == -1
    assert s.search([], 1) == -1


def test_random_against_brute():
    s = Solution()
    rng = random.Random(704)
    for _ in range(400):
        nums = sorted(rng.sample(range(-15, 16), rng.randint(0, 10)))
        target = rng.randint(-17, 17)
        assert s.search(nums, target) == brute_search(nums, target)
