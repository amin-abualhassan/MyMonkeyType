# ---
# id: lc.contains-duplicate.resolve-set-loop
# title: "Contains Duplicate (re-solve: set + loop)"
# kind: problem
# topics: [array, hashing]
# patterns: [hashing]
# structures: [set]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 217, slug: contains-duplicate}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.contains-duplicate
# drill_type: resolve
# recall: true
# requires: [For, add]
# prompt: Re-solve Contains Duplicate from a blank editor, in this style - a set of
#   the numbers seen so far and a loop that returns True at the first repeat.
# notes: The early return stops at the first repeat; O(n) time, O(n) space.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def containsDuplicate(self, nums: List[int]) -> bool:
        # @prefill-end
        # @type-start
        seen = set()
        for num in nums:
            if num in seen:
                return True
            seen.add(num)
        return False


# @type-end


# @tests
def brute_contains_duplicate(nums):
    return any(nums[i] == nums[j] for i in range(len(nums)) for j in range(i))


def test_examples():
    s = Solution()
    assert s.containsDuplicate([5, 2, 5]) is True
    assert s.containsDuplicate([1, 2, 3]) is False
    assert s.containsDuplicate([]) is False


def test_random_against_brute():
    rng = random.Random(2171)
    for _ in range(200):
        nums = [rng.randint(-4, 4) for _ in range(rng.randint(0, 7))]
        assert Solution().containsDuplicate(nums) == brute_contains_duplicate(nums)
