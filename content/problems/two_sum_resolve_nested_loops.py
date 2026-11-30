# ---
# id: lc.two-sum.resolve-nested-loops
# title: "Two Sum (re-solve: brute force with nested loops)"
# kind: problem
# topics: [array]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 1, slug: two-sum}
# complexity: {time: "O(n^2)", space: "O(1)"}
# variant_of: lc.two-sum
# drill_type: resolve
# recall: true
# forbids: [Dict]
# prompt: Re-solve Two Sum from a blank editor, in this style - brute force with two
#   nested index loops, the inner one starting just after the outer index, returning
#   the first pair that adds up to the target.
# notes: Starting j at i + 1 tries every pair once and never pairs an index with
#   itself. No extra memory, but O(n^2) time: the baseline to improve on with a dict.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        # @prefill-end
        # @type-start
        for i in range(len(nums)):
            for j in range(i + 1, len(nums)):
                if nums[i] + nums[j] == target:
                    return [i, j]
        return []


# @type-end


# @tests
def brute_pairs(nums, target):
    seen = {}
    pairs = set()
    for j, num in enumerate(nums):
        for i in seen.get(target - num, []):
            pairs.add((i, j))
        seen.setdefault(num, []).append(j)
    return pairs


def test_examples():
    s = Solution()
    assert s.twoSum([7, 1, 12, 3], 15) == [2, 3]
    assert s.twoSum([-4, 9, 6], 2) == [0, 2]
    assert s.twoSum([2, 8, 0, 8], 16) == [1, 3]


def test_edges():
    s = Solution()
    assert s.twoSum([0, 0], 0) == [0, 1]
    assert s.twoSum([5, 1, 5], 10) == [0, 2]
    assert s.twoSum([-3, 4], 1) == [0, 1]


def test_random_against_brute():
    rng = random.Random(12)
    for _ in range(300):
        n = rng.randint(2, 9)
        nums = [rng.randint(-6, 6) for _ in range(n)]
        i, j = rng.sample(range(n), 2)
        target = nums[i] + nums[j]
        res = Solution().twoSum(nums, target)
        assert len(res) == 2
        assert tuple(res) in brute_pairs(nums, target)
