# ---
# id: lc.product-of-array-except-self.resolve-running-suffix
# title: "Product of Array Except Self (re-solve: output array and a running suffix)"
# kind: problem
# topics: [array]
# patterns: [prefix-sum]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 238, slug: product-of-array-except-self}
# complexity: {time: "O(n)", space: "O(1) besides the output"}
# variant_of: lc.product-of-array-except-self
# drill_type: resolve
# recall: true
# requires: [AugAssign]
# prompt: Re-solve Product of Array Except Self from a blank editor, in this style -
#   O(1) extra space: fill res with the left products (res[i] = res[i - 1] *
#   nums[i - 1]), then walk back from the end with a running suffix product that
#   multiplies into res.
# notes: The output list doesn't count as extra space, so it stores the left products
#   and a single variable carries the right ones. Update res[i] before the suffix.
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
        for i in range(1, n):
            res[i] = res[i - 1] * nums[i - 1]
        suffix = 1
        for i in range(n - 1, -1, -1):
            res[i] *= suffix
            suffix *= nums[i]
        return res


# @type-end


# @tests
def brute_product_except_self(nums):
    return [math.prod(nums[:i]) * math.prod(nums[i + 1 :]) for i in range(len(nums))]


def test_examples():
    s = Solution()
    assert s.productExceptSelf([4, 5, 2]) == [10, 8, 20]
    assert s.productExceptSelf([-1, -1]) == [-1, -1]
    assert s.productExceptSelf([1, 2, 3, 4, 5]) == [120, 60, 40, 30, 24]


def test_zeros():
    s = Solution()
    assert s.productExceptSelf([6, 0, -1]) == [0, -6, 0]
    assert s.productExceptSelf([0, 3, 0, 2]) == [0, 0, 0, 0]
    assert s.productExceptSelf([0, 9]) == [9, 0]


def test_random_against_brute():
    rng = random.Random(2382)
    for _ in range(300):
        nums = [rng.randint(-3, 3) for _ in range(rng.randint(2, 7))]
        assert Solution().productExceptSelf(nums) == brute_product_except_self(nums)
