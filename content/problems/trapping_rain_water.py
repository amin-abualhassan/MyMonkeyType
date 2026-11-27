# ---
# id: lc.trapping-rain-water
# title: Trapping Rain Water
# kind: problem
# topics: [array]
# patterns: [two-pointers]
# difficulty: hard
# sources: [neetcode-150, grind-75]
# leetcode: {id: 42, slug: trapping-rain-water}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: Bars of width 1 stand side by side with the given heights. After it rains,
#   how many units of water are held between them?
# notes: Advance the pointer on the lower side; its water level is already fixed by
#   the highest bar seen on that side.
# ---
from typing import List


# @prefill-start
class Solution:
    def trap(self, height: List[int]) -> int:
        # @prefill-end
        # @type-start
        l, r = 0, len(height) - 1
        left_max = right_max = 0
        res = 0
        while l < r:
            if height[l] < height[r]:
                left_max = max(left_max, height[l])
                res += left_max - height[l]
                l += 1
            else:
                right_max = max(right_max, height[r])
                res += right_max - height[r]
                r -= 1
        return res


# @type-end


# @tests
def test_trap():
    s = Solution()
    assert s.trap([3, 0, 1, 0, 2]) == 5
    assert s.trap([1, 0, 2, 0, 1, 3]) == 4
    assert s.trap([5, 1, 4, 2, 1, 4]) == 8


def test_edges():
    s = Solution()
    assert s.trap([]) == 0
    assert s.trap([3]) == 0
    assert s.trap([1, 2, 3]) == 0
    assert s.trap([2, 0, 2]) == 2
