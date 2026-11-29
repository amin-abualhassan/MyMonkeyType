# ---
# id: lc.single-number.resolve-counter
# title: "Single Number (re-solve: Counter)"
# kind: problem
# topics: [array, hashing]
# patterns: [counting]
# structures: [counter]
# difficulty: easy
# sources: [neetcode-150]
# leetcode: {id: 136, slug: single-number}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.single-number
# drill_type: resolve
# recall: true
# requires: [Counter]
# prompt: Re-solve Single Number from a blank editor, in this style - count the
#   numbers with a Counter and return the one whose count is 1.
# notes: Obvious and linear, and it works for any repeat pattern, but the Counter is
#   O(n) extra space, which misses the constant-space requirement that XOR meets.
# ---
import random
from collections import Counter
from typing import List


# @prefill-start
class Solution:
    def singleNumber(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        count = Counter(nums)
        for num, c in count.items():
            if c == 1:
                return num


# @type-end


# @tests
def brute_single(nums):
    return next(x for x in nums if nums.count(x) == 1)


def test_examples():
    s = Solution()
    assert s.singleNumber([1, 1, 5]) == 5
    assert s.singleNumber([7, -7, 7, 2, 2]) == -7
    assert s.singleNumber([3, 6, 9, 6, 3]) == 9


def test_edges():
    s = Solution()
    assert s.singleNumber([0]) == 0
    assert s.singleNumber([-3, 4, 4]) == -3
    assert s.singleNumber([5, 5, 0]) == 0


def test_random_against_brute():
    rng = random.Random(1362)
    for _ in range(300):
        values = rng.sample(range(-500, 500), rng.randint(1, 12))
        nums = values + values[1:]
        rng.shuffle(nums)
        assert Solution().singleNumber(nums) == brute_single(nums) == values[0]
