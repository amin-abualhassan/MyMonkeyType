# ---
# id: lc.two-sum
# title: Two Sum
# kind: problem
# topics: [array, hashing]
# patterns: [hashing]
# structures: [hashmap]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 1, slug: two-sum}
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: Find two different positions in a list of integers whose values add up to a
#   target, and return those two indices. Exactly one such pair exists, and one
#   position can't be used twice.
# notes: One pass with a dict from value to index. Look up target - num before
#   storing num, so an element is never paired with itself.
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
            diff = target - num  # @blank
            if diff in seen:
                return [seen[diff], i]
            seen[num] = i  # @blank
        return []


# @type-end


# @tests
def brute_pairs(nums, target):
    n = len(nums)
    return {
        (i, j) for i in range(n) for j in range(i + 1, n) if nums[i] + nums[j] == target
    }


def test_examples():
    s = Solution()
    assert s.twoSum([3, 8, 11, 5], 13) == [1, 3]
    assert s.twoSum([-3, 7, 2, -1], -4) == [0, 3]
    assert s.twoSum([0, 6, 0], 0) == [0, 2]


def test_edges():
    s = Solution()
    assert s.twoSum([4, 4], 8) == [0, 1]
    assert s.twoSum([5, 1, 9], 10) == [1, 2]
    assert s.twoSum([-7, 12], 5) == [0, 1]


def test_random_against_brute():
    rng = random.Random(1)
    for _ in range(400):
        n = rng.randint(2, 8)
        nums = [rng.randint(-5, 5) for _ in range(n)]
        i, j = rng.sample(range(n), 2)
        target = nums[i] + nums[j]
        res = Solution().twoSum(nums, target)
        assert len(res) == 2
        assert tuple(sorted(res)) in brute_pairs(nums, target)
