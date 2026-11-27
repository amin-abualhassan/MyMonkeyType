# ---
# id: lc.single-number
# title: Single Number
# kind: problem
# topics: [array, bit]
# patterns: [bit-manip]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150]
# leetcode: {id: 136, slug: single-number}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: In a non-empty list, every value occurs exactly twice except one value
#   that occurs once. Find that lone value in linear time with constant extra space.
# notes: x ^ x == 0, x ^ 0 == x, and XOR ignores order, so XOR-ing the whole list
#   cancels every pair and leaves the single value. Works for negatives too.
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
            res ^= num  # @blank
        return res


# @type-end


# @tests
def brute_single(nums):
    return next(v for v, c in Counter(nums).items() if c == 1)


def test_single_number():
    s = Solution()
    assert s.singleNumber([8]) == 8
    assert s.singleNumber([3, 5, 3]) == 5
    assert s.singleNumber([6, 1, 9, 1, 6]) == 9


def test_negatives_and_zero():
    s = Solution()
    assert s.singleNumber([-4, 2, 2]) == -4
    assert s.singleNumber([0, -7, -7]) == 0
    assert s.singleNumber([-30000, 30000, 30000]) == -30000
    assert s.singleNumber([5, -5, 5]) == -5


def test_random_against_brute():
    rng = random.Random(136)
    for _ in range(400):
        values = rng.sample(range(-1000, 1000), rng.randint(1, 15))
        nums = values + values[1:]
        rng.shuffle(nums)
        assert Solution().singleNumber(nums) == brute_single(nums) == values[0]
