# ---
# id: lc.product-of-array-except-self.resolve-prefix-suffix-lists
# title: "Product of Array Except Self (re-solve: prefix and suffix lists)"
# kind: problem
# topics: [array]
# patterns: [prefix-sum]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 238, slug: product-of-array-except-self}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.product-of-array-except-self
# drill_type: resolve
# recall: true
# forbids: [AugAssign]
# prompt: Re-solve Product of Array Except Self from a blank editor, in this style -
#   a prefix list (product of everything left of i) and a suffix list (product of
#   everything right of i), both starting at 1, then multiply them position by
#   position.
# notes: Easiest to reason about: each list is a one-line recurrence. It spends two
#   extra lists, which the output-array version folds into one running product.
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
        prefix = [1] * n
        suffix = [1] * n
        for i in range(1, n):
            prefix[i] = prefix[i - 1] * nums[i - 1]
        for i in range(n - 2, -1, -1):
            suffix[i] = suffix[i + 1] * nums[i + 1]
        return [prefix[i] * suffix[i] for i in range(n)]


# @type-end


# @tests
def brute_product_except_self(nums):
    return [
        math.prod(x for j, x in enumerate(nums) if j != i) for i in range(len(nums))
    ]


def test_examples():
    s = Solution()
    assert s.productExceptSelf([3, 1, 2]) == [2, 6, 3]
    assert s.productExceptSelf([2, -3, 4, -1]) == [12, -8, 6, -24]
    assert s.productExceptSelf([1, 1]) == [1, 1]


def test_zeros():
    s = Solution()
    assert s.productExceptSelf([-2, 5, 0]) == [0, 0, -10]
    assert s.productExceptSelf([0, 0]) == [0, 0]
    assert s.productExceptSelf([0, 2, 3, 0]) == [0, 0, 0, 0]


def test_random_against_brute():
    rng = random.Random(2381)
    for _ in range(300):
        nums = [rng.randint(-3, 3) for _ in range(rng.randint(2, 7))]
        assert Solution().productExceptSelf(nums) == brute_product_except_self(nums)
