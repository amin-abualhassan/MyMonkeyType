# ---
# id: lc.container-with-most-water
# title: Container With Most Water
# kind: problem
# topics: [array, greedy]
# patterns: [two-pointers, greedy]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 11, slug: container-with-most-water}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: Vertical walls stand at positions 0..n-1 with the listed heights. Pick two
#   walls that, with the ground between them, hold the most water, and return that
#   amount: their distance times the shorter of the two heights.
# notes: Start with the widest pair and always move the shorter wall inward. Keeping
#   the shorter wall can only lose width at the same height, so it can't be part of a
#   better pair.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def maxArea(self, height: List[int]) -> int:
        # @prefill-end
        # @type-start
        l, r = 0, len(height) - 1
        res = 0
        while l < r:
            res = max(res, (r - l) * min(height[l], height[r]))  # @blank
            if height[l] < height[r]:  # @blank
                l += 1
            else:
                r -= 1
        return res


# @type-end


# @tests
def brute_max_area(height):
    n = len(height)
    return max(
        (j - i) * min(height[i], height[j]) for i in range(n) for j in range(i + 1, n)
    )


def test_examples():
    s = Solution()
    assert s.maxArea([2, 7, 3, 8, 1, 6]) == 24
    assert s.maxArea([5, 4, 3, 2, 1]) == 6
    assert s.maxArea([1, 9, 9, 1]) == 9


def test_edges():
    s = Solution()
    assert s.maxArea([3, 9]) == 3
    assert s.maxArea([4, 4]) == 4
    assert s.maxArea([0, 0, 0]) == 0
    assert s.maxArea([6, 0, 0, 0, 6]) == 24


def test_random_against_brute():
    rng = random.Random(11)
    for _ in range(400):
        height = [rng.randint(0, 9) for _ in range(rng.randint(2, 8))]
        assert Solution().maxArea(height) == brute_max_area(height)
