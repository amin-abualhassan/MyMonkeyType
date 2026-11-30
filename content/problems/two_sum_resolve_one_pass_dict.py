# ---
# id: lc.two-sum.resolve-one-pass-dict
# title: "Two Sum (re-solve: one pass with a dict and enumerate)"
# kind: problem
# topics: [array, hashing]
# patterns: [hashing]
# structures: [hashmap]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 1, slug: two-sum}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.two-sum
# drill_type: resolve
# recall: true
# requires: [Dict, enumerate]
# prompt: Re-solve Two Sum from a blank editor, in this style - one enumerate loop
#   with a dict from value to index; look up target - num first, and only then store
#   num.
# notes: Checking before storing is what keeps an element from pairing with itself,
#   and it still finds two equal values. One pass, O(n) time for O(n) extra space.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        # @prefill-end
        # @type-start
        seen = {}
        for i, num in enumerate(nums):
            diff = target - num
            if diff in seen:
                return [seen[diff], i]
            seen[num] = i
        return []


# @type-end


# @tests
def brute_valid(nums, target, res):
    i, j = res
    return i < j and nums[i] + nums[j] == target


def test_examples():
    s = Solution()
    assert s.twoSum([6, 2, 10, 4], 14) == [2, 3]
    assert s.twoSum([1, -6, 9], 3) == [1, 2]
    assert s.twoSum([5, 0, -5], 0) == [0, 2]


def test_edges():
    s = Solution()
    assert s.twoSum([3, 3], 6) == [0, 1]
    assert s.twoSum([3, 2, 4], 6) == [1, 2]
    assert s.twoSum([-2, -8, 1], -10) == [0, 1]


def test_random_against_brute():
    rng = random.Random(11)
    for _ in range(300):
        n = rng.randint(2, 9)
        nums = [rng.randint(-6, 6) for _ in range(n)]
        i, j = rng.sample(range(n), 2)
        target = nums[i] + nums[j]
        res = Solution().twoSum(nums, target)
        assert len(res) == 2
        assert brute_valid(nums, target, res)
