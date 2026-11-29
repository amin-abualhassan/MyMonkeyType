# ---
# id: lc.missing-number.resolve-set
# title: "Missing Number (re-solve: a set)"
# kind: problem
# topics: [array, hashing]
# patterns: [hashing]
# structures: [set]
# difficulty: easy
# sources: [neetcode-150, blind-75]
# leetcode: {id: 268, slug: missing-number}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.missing-number
# drill_type: resolve
# recall: true
# requires: [set]
# prompt: Re-solve Missing Number from a blank editor, in this style - put nums in a
#   set, then loop i over 0..len(nums) and return the first i the set doesn't have.
# notes: Easy to see why it works, and set lookups are O(1) on average, but it costs
#   O(n) extra space; the sum formula or XOR need none.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def missingNumber(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        num_set = set(nums)
        for i in range(len(nums) + 1):
            if i not in num_set:
                return i


# @type-end


# @tests
def brute_missing(nums):
    ordered = sorted(nums)
    for i, num in enumerate(ordered):
        if num != i:
            return i
    return len(nums)


def test_examples():
    s = Solution()
    assert s.missingNumber([3, 2, 0]) == 1
    assert s.missingNumber([6, 4, 2, 3, 5, 1]) == 0
    assert s.missingNumber([2, 4, 0, 3]) == 1


def test_ends_of_range():
    s = Solution()
    assert s.missingNumber([0]) == 1
    assert s.missingNumber([1]) == 0
    assert s.missingNumber([0, 1, 2]) == 3
    assert s.missingNumber([3, 1, 2]) == 0


def test_random_against_brute():
    rng = random.Random(2683)
    for _ in range(300):
        n = rng.randint(1, 25)
        nums = list(range(n + 1))
        gone = nums.pop(rng.randint(0, n))
        rng.shuffle(nums)
        assert Solution().missingNumber(nums) == brute_missing(nums) == gone
