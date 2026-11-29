# ---
# id: lc.missing-number.resolve-sum-formula
# title: "Missing Number (re-solve: the sum formula)"
# kind: problem
# topics: [array, math]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150, blind-75]
# leetcode: {id: 268, slug: missing-number}
# complexity: {time: "O(n)", space: "O(1)"}
# variant_of: lc.missing-number
# drill_type: resolve
# recall: true
# requires: [sum]
# forbids: [For]
# prompt: Re-solve Missing Number from a blank editor, in this style - with the
#   arithmetic series formula: the numbers 0 to n have a known total, and the
#   missing one is how far the list falls short of it.
# notes: The full range sums to n * (n + 1) // 2, so the shortfall is the missing
#   value. Python ints never overflow; in fixed-width languages XOR is the safer pick.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def missingNumber(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        n = len(nums)
        return n * (n + 1) // 2 - sum(nums)


# @type-end


# @tests
def brute_missing(nums):
    return next(x for x in range(len(nums) + 1) if x not in nums)


def test_examples():
    s = Solution()
    assert s.missingNumber([2, 0]) == 1
    assert s.missingNumber([0, 2, 3]) == 1
    assert s.missingNumber([4, 1, 0, 3]) == 2


def test_ends_of_range():
    s = Solution()
    assert s.missingNumber([0]) == 1
    assert s.missingNumber([1]) == 0
    assert s.missingNumber([1, 2]) == 0
    assert s.missingNumber([0, 1, 2]) == 3


def test_random_against_brute():
    rng = random.Random(2681)
    for _ in range(300):
        n = rng.randint(1, 25)
        nums = list(range(n + 1))
        gone = nums.pop(rng.randint(0, n))
        rng.shuffle(nums)
        assert Solution().missingNumber(nums) == brute_missing(nums) == gone
