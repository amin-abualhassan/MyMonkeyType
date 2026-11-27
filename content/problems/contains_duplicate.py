# ---
# id: lc.contains-duplicate
# title: Contains Duplicate
# kind: problem
# topics: [array, hashing]
# patterns: [hashing]
# structures: [set]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 217, slug: contains-duplicate}
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: Report whether any value shows up more than once in a list of integers:
#   True as soon as one number repeats, False when all of them are distinct.
# notes: Keep a set of the numbers seen so far and stop at the first one that is
#   already in it. Sorting and comparing neighbours also works, in O(n log n).
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def containsDuplicate(self, nums: List[int]) -> bool:
        # @prefill-end
        # @type-start
        seen = set()
        for num in nums:
            if num in seen:  # @blank
                return True
            seen.add(num)
        return False


# @type-end


# @tests
def brute_contains_duplicate(nums):
    n = len(nums)
    return any(nums[i] == nums[j] for i in range(n) for j in range(i + 1, n))


def test_examples():
    s = Solution()
    assert s.containsDuplicate([4, 7, 1, 7]) is True
    assert s.containsDuplicate([9, 3, 5, 8]) is False
    assert s.containsDuplicate([-2, 0, 2, -2]) is True
    assert s.containsDuplicate([-1, 1]) is False


def test_edges():
    s = Solution()
    assert s.containsDuplicate([]) is False
    assert s.containsDuplicate([6]) is False
    assert s.containsDuplicate([0, 0]) is True


def test_random_against_brute():
    rng = random.Random(217)
    for _ in range(300):
        nums = [rng.randint(-6, 6) for _ in range(rng.randint(0, 8))]
        assert Solution().containsDuplicate(nums) == brute_contains_duplicate(nums)
