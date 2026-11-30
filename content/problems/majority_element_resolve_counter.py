# ---
# id: lc.majority-element.resolve-counter
# title: "Majority Element (re-solve: Counter)"
# kind: problem
# topics: [array, hashing]
# patterns: [counting]
# structures: [counter]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 169, slug: majority-element}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.majority-element
# drill_type: resolve
# recall: true
# requires: [Counter]
# prompt: Re-solve Majority Element from a blank editor, in this style - build a
#   Counter of nums and return the value with the highest count, using max with
#   key=count.get.
# notes: The most frequent value must be the majority, since it fills over half the
#   list. Linear time, but O(n) extra space where Boyer-Moore needs O(1).
# ---
import random
from collections import Counter
from typing import List


# @prefill-start
class Solution:
    def majorityElement(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        count = Counter(nums)
        return max(count, key=count.get)


# @type-end


# @tests
def brute_majority(nums):
    return next(x for x in nums if nums.count(x) * 2 > len(nums))


def test_examples():
    s = Solution()
    assert s.majorityElement([4, 4, 7]) == 4
    assert s.majorityElement([2, 3, 2, 3, 2]) == 2
    assert s.majorityElement([0, 5, 5, 5]) == 5


def test_edges():
    s = Solution()
    assert s.majorityElement([-1]) == -1
    assert s.majorityElement([-6, -6]) == -6
    assert s.majorityElement([1, 8, 8, 1, 8, 8, 1]) == 8


def test_random_against_brute():
    rng = random.Random(1691)
    for _ in range(300):
        n = rng.randint(1, 9)
        major = rng.randint(-4, 4)
        nums = [major] * rng.randint(n // 2 + 1, n)
        nums += [rng.randint(-4, 4) for _ in range(n - len(nums))]
        rng.shuffle(nums)
        assert Solution().majorityElement(nums) == brute_majority(nums) == major
