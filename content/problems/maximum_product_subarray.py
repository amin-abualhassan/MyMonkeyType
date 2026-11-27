# ---
# id: lc.maximum-product-subarray
# title: Maximum Product Subarray
# kind: problem
# topics: [dp, array]
# patterns: [dp-1d]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 152, slug: maximum-product-subarray}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: Find the contiguous, non-empty run of numbers in nums whose product is the
#   largest, and return that product. The numbers may be negative or zero.
# notes: Track both the largest and the smallest product ending here: a negative
#   number turns the smallest into the largest. Each new number either starts a fresh
#   run or extends one of the two.
# ---
import random
from math import prod
from typing import List


# @prefill-start
class Solution:
    def maxProduct(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        res = cur_max = cur_min = nums[0]
        for num in nums[1:]:
            options = (num, cur_max * num, cur_min * num)  # @blank
            cur_max, cur_min = max(options), min(options)
            res = max(res, cur_max)
        return res


# @type-end


# @tests
def brute_max_product(nums):
    n = len(nums)
    return max(prod(nums[i:j]) for i in range(n) for j in range(i + 1, n + 1))


def test_examples():
    s = Solution()
    assert s.maxProduct([2, -5, -2, -4, 3]) == 24
    assert s.maxProduct([-2, 3, -4]) == 24
    assert s.maxProduct([3, -1, 4]) == 4
    assert s.maxProduct([-2, -4]) == 8


def test_edges():
    s = Solution()
    assert s.maxProduct([-3]) == -3
    assert s.maxProduct([0, -1]) == 0
    assert s.maxProduct([-1, 0, -1]) == 0
    assert s.maxProduct([-5, 0, 2]) == 2


def test_random_against_brute():
    s = Solution()
    rng = random.Random(152)
    for _ in range(300):
        nums = [rng.randint(-4, 4) for _ in range(rng.randint(1, 9))]
        assert s.maxProduct(nums) == brute_max_product(nums)
