# ---
# id: lc.binary-search.resolve-bisect
# title: "Binary Search (re-solve: bisect_left)"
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
# requires: [bisect_left]
# prompt: Re-solve Binary Search from a blank editor, in this style - bisect.bisect_left
#   finds where the target would go, then check that slot really holds it.
# notes: bisect_left returns an insertion point, not a match, and it can be len(nums);
#   test i < len(nums) before reading nums[i]. Same O(log n), less to get wrong.
# ---
import bisect
import random
from typing import List


# @prefill-start
class Solution:
    def search(self, nums: List[int], target: int) -> int:
        # @prefill-end
        # @type-start
        i = bisect.bisect_left(nums, target)
        if i < len(nums) and nums[i] == target:  # @blank
            return i
        return -1


# @type-end


# @tests
def brute_search(nums, target):
    return nums.index(target) if target in nums else -1


def test_insertion_point_past_end():
    s = Solution()
    assert s.search([2, 4, 6], 7) == -1
    assert s.search([2, 4, 6], 6) == 2
    assert s.search([], 5) == -1


def test_between_and_before():
    s = Solution()
    assert s.search([-5, 0, 5], -6) == -1
    assert s.search([-5, 0, 5], 1) == -1
    assert s.search([-5, 0, 5], -5) == 0
    assert s.search([8], 8) == 0


def test_random_against_brute():
    rng = random.Random(7042)
    for _ in range(300):
        nums = sorted(rng.sample(range(-12, 13), rng.randint(0, 9)))
        target = rng.randint(-14, 14)
        assert Solution().search(nums, target) == brute_search(nums, target)
