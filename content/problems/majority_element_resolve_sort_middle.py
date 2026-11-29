# ---
# id: lc.majority-element.resolve-sort-middle
# title: "Majority Element (re-solve: sort and take the middle)"
# kind: problem
# topics: [array, sorting]
# structures: [array]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 169, slug: majority-element}
# complexity: {time: "O(n log n)", space: "O(1) besides the sort"}
# variant_of: lc.majority-element
# drill_type: resolve
# recall: true
# requires: [sort]
# prompt: Re-solve Majority Element from a blank editor, in this style - sort nums in
#   place and return the element at index len(nums) // 2.
# notes: A value filling more than half of a sorted list always covers its middle
#   index. Two lines, but O(n log n) and it reorders the input.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def majorityElement(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        nums.sort()
        return nums[len(nums) // 2]


# @type-end


# @tests
def brute_majority(nums):
    return next(x for x in nums if nums.count(x) * 2 > len(nums))


def test_examples():
    s = Solution()
    assert s.majorityElement([9, 9, 3]) == 9
    assert s.majorityElement([1, 4, 4, 4, 2]) == 4
    assert s.majorityElement([5, 0, 0, 5, 0, 0]) == 0


def test_edges():
    s = Solution()
    assert s.majorityElement([0]) == 0
    assert s.majorityElement([-2, -2]) == -2
    assert s.majorityElement([-7, 3, 3]) == 3
    assert s.majorityElement([-1, -1, 6]) == -1


def test_random_against_brute():
    rng = random.Random(1693)
    for _ in range(300):
        n = rng.randint(1, 9)
        major = rng.randint(-3, 3)
        nums = [major] * rng.randint(n // 2 + 1, n)
        nums += [rng.randint(-3, 3) for _ in range(n - len(nums))]
        rng.shuffle(nums)
        expected = brute_majority(nums)
        assert Solution().majorityElement(nums[:]) == expected == major
