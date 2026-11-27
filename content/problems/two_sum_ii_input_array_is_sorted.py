# ---
# id: lc.two-sum-ii-input-array-is-sorted
# title: Two Sum II Input Array Is Sorted
# kind: problem
# topics: [array]
# patterns: [two-pointers]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 167, slug: two-sum-ii-input-array-is-sorted}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: In a list of integers sorted in ascending order, find the two different
#   positions whose values add up to a target and return them as 1-based indices,
#   smaller first. Exactly one pair works. Use only constant extra space.
# notes: Pointers at both ends: a sum that is too small moves l right, one that is too
#   big moves r left; each move drops a value that can't be in any pair. The answer is
#   1-based.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def twoSum(self, numbers: List[int], target: int) -> List[int]:
        # @prefill-end
        # @type-start
        l, r = 0, len(numbers) - 1
        while l < r:
            total = numbers[l] + numbers[r]
            if total == target:
                return [l + 1, r + 1]  # @blank
            if total < target:  # @blank
                l += 1
            else:
                r -= 1
        return []


# @type-end


# @tests
def brute_pairs(numbers, target):
    n = len(numbers)
    return [
        [i + 1, j + 1]
        for i in range(n)
        for j in range(i + 1, n)
        if numbers[i] + numbers[j] == target
    ]


def test_examples():
    s = Solution()
    assert s.twoSum([1, 3, 4, 9], 13) == [3, 4]
    assert s.twoSum([-5, -2, 0, 7], -7) == [1, 2]
    assert s.twoSum([-4, 1, 6, 8, 20], 14) == [3, 4]


def test_edges():
    s = Solution()
    assert s.twoSum([2, 2, 5], 4) == [1, 2]
    assert s.twoSum([-1, 0], -1) == [1, 2]
    assert s.twoSum([3, 3, 3], 6) in ([1, 2], [1, 3], [2, 3])


def test_random_against_brute():
    rng = random.Random(167)
    for _ in range(400):
        n = rng.randint(2, 8)
        numbers = sorted(rng.randint(-6, 6) for _ in range(n))
        i, j = sorted(rng.sample(range(n), 2))
        target = numbers[i] + numbers[j]
        assert Solution().twoSum(numbers, target) in brute_pairs(numbers, target)
