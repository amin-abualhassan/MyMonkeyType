# ---
# id: lc.missing-number.resolve-xor
# title: "Missing Number (re-solve: XOR of indices and values)"
# kind: problem
# topics: [array, bit, math]
# patterns: [bit-manip]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150, blind-75]
# leetcode: {id: 268, slug: missing-number}
# complexity: {time: "O(n)", space: "O(1)"}
# variant_of: lc.missing-number
# drill_type: resolve
# recall: true
# requires: [BitXor]
# prompt: Re-solve Missing Number from a blank editor, in this style - start res at
#   len(nums), then XOR in every index and every value with one enumerate loop.
# notes: Each present value cancels against the equal index, leaving the missing one.
#   res starts at n because the indices stop at n - 1. No overflow in any language.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def missingNumber(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        res = len(nums)
        for i, num in enumerate(nums):
            res ^= i ^ num
        return res


# @type-end


# @tests
def brute_missing(nums):
    return sum(range(len(nums) + 1)) - sum(nums)


def test_examples():
    s = Solution()
    assert s.missingNumber([1, 3, 0]) == 2
    assert s.missingNumber([5, 4, 2, 1, 0]) == 3
    assert s.missingNumber([6, 0, 1, 2, 4, 5]) == 3


def test_ends_of_range():
    s = Solution()
    assert s.missingNumber([1]) == 0
    assert s.missingNumber([0]) == 1
    assert s.missingNumber([2, 1]) == 0
    assert s.missingNumber([0, 1]) == 2


def test_random_against_brute():
    rng = random.Random(2682)
    for _ in range(300):
        n = rng.randint(1, 25)
        nums = list(range(n + 1))
        gone = nums.pop(rng.randint(0, n))
        rng.shuffle(nums)
        assert Solution().missingNumber(nums) == brute_missing(nums) == gone
