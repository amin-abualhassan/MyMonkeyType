# ---
# id: lc.product-of-array-except-self
# title: Product of Array Except Self
# kind: problem
# topics: [array]
# patterns: [prefix-sum]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 238, slug: product-of-array-except-self}
# complexity: {time: "O(n)", space: "O(1) besides the output"}
# prompt: For every position in a list of integers, compute the product of all the
#   other elements. Division is off limits, and it should run in linear time.
# notes: res[i] is the product of everything left of i times everything right of i.
#   A forward pass stores the left products in res, a backward pass multiplies in a
#   running right product. Division would break on zeros anyway.
# ---
import math
import random
from typing import List


# @prefill-start
class Solution:
    def productExceptSelf(self, nums: List[int]) -> List[int]:
        # @prefill-end
        # @type-start
        n = len(nums)
        res = [1] * n
        prefix = 1
        for i in range(n):
            res[i] = prefix  # @blank
            prefix *= nums[i]
        suffix = 1
        for i in range(n - 1, -1, -1):
            res[i] *= suffix  # @blank
            suffix *= nums[i]
        return res


# @type-end


# @tests
def brute_product_except_self(nums):
    return [math.prod(nums[:i] + nums[i + 1 :]) for i in range(len(nums))]


def test_examples():
    s = Solution()
    assert s.productExceptSelf([2, 3, 4]) == [12, 8, 6]
    assert s.productExceptSelf([-1, 2, -3]) == [-6, 3, -2]
    assert s.productExceptSelf([1, 5, 1, 2]) == [10, 2, 10, 5]


def test_zeros_and_pairs():
    s = Solution()
    assert s.productExceptSelf([3, 0, 5]) == [0, 15, 0]
    assert s.productExceptSelf([0, 4, 0]) == [0, 0, 0]
    assert s.productExceptSelf([7, -2]) == [-2, 7]


def test_random_against_brute():
    rng = random.Random(238)
    for _ in range(400):
        nums = [rng.randint(-4, 4) for _ in range(rng.randint(2, 7))]
        assert Solution().productExceptSelf(nums) == brute_product_except_self(nums)
