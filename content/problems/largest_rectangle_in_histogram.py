# ---
# id: lc.largest-rectangle-in-histogram
# title: Largest Rectangle in Histogram
# kind: problem
# topics: [array, stack]
# patterns: [monotonic-stack]
# structures: [monotonic-stack]
# difficulty: hard
# sources: [neetcode-150, grind-75]
# leetcode: {id: 84, slug: largest-rectangle-in-histogram}
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: A histogram is a row of width-1 bars with the given heights. Find the area
#   of the biggest axis-aligned rectangle that fits entirely inside the bars.
# notes: Keep bar indices in a stack of increasing heights. When a lower bar arrives,
#   each popped bar is the shortest of a rectangle that spans from the new stack top
#   + 1 to i - 1. A trailing 0 flushes the stack at the end.
# ---
from typing import List


# @prefill-start
class Solution:
    def largestRectangleArea(self, heights: List[int]) -> int:
        # @prefill-end
        # @type-start
        stack = []
        res = 0
        for i, h in enumerate(heights + [0]):
            while stack and heights[stack[-1]] >= h:
                height = heights[stack.pop()]
                width = i - stack[-1] - 1 if stack else i
                res = max(res, height * width)
            stack.append(i)
        return res


# @type-end


# @tests
import random


def brute(heights):
    best = 0
    for i in range(len(heights)):
        low = heights[i]
        for j in range(i, len(heights)):
            low = min(low, heights[j])
            best = max(best, low * (j - i + 1))
    return best


def test_examples():
    s = Solution()
    assert s.largestRectangleArea([3, 1, 3, 2, 2]) == 6
    assert s.largestRectangleArea([1, 2, 3, 4, 5]) == 9
    assert s.largestRectangleArea([5, 4, 3, 2, 1]) == 9
    assert s.largestRectangleArea([2, 0, 2]) == 2


def test_edges():
    s = Solution()
    assert s.largestRectangleArea([]) == 0
    assert s.largestRectangleArea([7]) == 7
    assert s.largestRectangleArea([4, 4, 4]) == 12
    assert s.largestRectangleArea([0, 0]) == 0


def test_against_brute_force():
    s = Solution()
    rng = random.Random(84)
    for _ in range(200):
        heights = [rng.randint(0, 6) for _ in range(rng.randint(0, 9))]
        assert s.largestRectangleArea(heights) == brute(heights)
