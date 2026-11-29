# ---
# id: lc.contains-duplicate.resolve-one-line
# title: "Contains Duplicate (re-solve: one line with a set)"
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
# requires: [set]
# forbids: [For]
# prompt: Re-solve Contains Duplicate from a blank editor, in this style - one
#   return line that compares the length of a set with the length of the list.
# notes: A set drops repeats, so it is shorter exactly when something repeats. It
#   always builds the whole set (no early stop).
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def containsDuplicate(self, nums: List[int]) -> bool:
        # @prefill-end
        # @type-start
        return len(set(nums)) != len(nums)


# @type-end


# @tests
def brute_contains_duplicate(nums):
    return any(nums[i] == nums[j] for i in range(len(nums)) for j in range(i))


def test_examples():
    s = Solution()
    assert s.containsDuplicate([0, 0]) is True
    assert s.containsDuplicate([7]) is False
    assert s.containsDuplicate([-3, 3, -3]) is True


def test_random_against_brute():
    rng = random.Random(2172)
    for _ in range(200):
        nums = [rng.randint(-4, 4) for _ in range(rng.randint(0, 7))]
        assert Solution().containsDuplicate(nums) == brute_contains_duplicate(nums)
