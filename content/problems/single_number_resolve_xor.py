# ---
# id: lc.single-number.resolve-xor
# title: "Single Number (re-solve: XOR everything)"
# kind: problem
# topics: [array, bit]
# patterns: [bit-manip]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150]
# leetcode: {id: 136, slug: single-number}
# complexity: {time: "O(n)", space: "O(1)"}
# variant_of: lc.single-number
# drill_type: resolve
# recall: true
# requires: [BitXor]
# prompt: Re-solve Single Number from a blank editor, in this style - start res at 0
#   and XOR every number into it; what is left is the lone value.
# notes: x ^ x is 0 and x ^ 0 is x, in any order, so every pair cancels. The only
#   approach that meets both the linear-time and the constant-space requirement.
# ---
import random
from collections import Counter
from typing import List


# @prefill-start
class Solution:
    def singleNumber(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        res = 0
        for num in nums:
            res ^= num
        return res


# @type-end


# @tests
def brute_single(nums):
    return next(v for v, c in Counter(nums).items() if c == 1)


def test_examples():
    s = Solution()
    assert s.singleNumber([2, 7, 2]) == 7
    assert s.singleNumber([10, 20, 10, 30, 20]) == 30
    assert s.singleNumber([4, -1, 4, 0, 0]) == -1


def test_edges():
    s = Solution()
    assert s.singleNumber([-9]) == -9
    assert s.singleNumber([0, 3, 3]) == 0
    assert s.singleNumber([-8, 8, -8]) == 8


def test_random_against_brute():
    rng = random.Random(1361)
    for _ in range(300):
        values = rng.sample(range(-500, 500), rng.randint(1, 12))
        nums = values + values[1:]
        rng.shuffle(nums)
        assert Solution().singleNumber(nums) == brute_single(nums) == values[0]
