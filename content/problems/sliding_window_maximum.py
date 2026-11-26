# ---
# id: lc.sliding-window-maximum
# title: Sliding Window Maximum
# kind: problem
# topics: [array, queue]
# patterns: [sliding-window, monotonic-deque]
# structures: [monotonic-deque, deque]
# difficulty: hard
# sources: [neetcode-150]
# leetcode: {id: 239, slug: sliding-window-maximum}
# related: [ds.monotonic-deque]
# complexity: {time: "O(n)", space: "O(k)"}
# prompt: A window of fixed size k moves one step at a time from the left end of an
#   int list to the right end. Return the largest value inside the window at each
#   of its positions.
# notes: Keep indices in a deque whose values decrease from front to back. Pop
#   smaller-or-equal values from the back before appending, and drop the front once
#   it falls out of the window; the front is the current maximum.
# ---
from collections import deque
from typing import List


# @prefill-start
class Solution:
    def maxSlidingWindow(self, nums: List[int], k: int) -> List[int]:
        # @prefill-end
        # @type-start
        q = deque()
        res = []
        for i, x in enumerate(nums):
            while q and nums[q[-1]] <= x:
                q.pop()
            q.append(i)
            if q[0] <= i - k:
                q.popleft()
            if i >= k - 1:
                res.append(nums[q[0]])
        return res


# @type-end


# @tests
import random


def test_examples():
    s = Solution()
    assert s.maxSlidingWindow([2, 7, 1, 0, 5, 3, 9], 3) == [7, 7, 5, 5, 9]
    assert s.maxSlidingWindow([6, 5, 4, 3], 2) == [6, 5, 4]
    assert s.maxSlidingWindow([-4, -2, -9, -1], 2) == [-2, -2, -1]


def test_edges():
    s = Solution()
    assert s.maxSlidingWindow([8], 1) == [8]
    assert s.maxSlidingWindow([3, 1, 2], 1) == [3, 1, 2]
    assert s.maxSlidingWindow([3, 1, 2], 3) == [3]
    assert s.maxSlidingWindow([5, 5, 5, 5], 2) == [5, 5, 5]


def test_against_brute_force():
    s = Solution()
    rng = random.Random(239)
    for _ in range(200):
        nums = [rng.randint(-5, 5) for _ in range(rng.randint(1, 12))]
        k = rng.randint(1, len(nums))
        expected = [max(nums[i : i + k]) for i in range(len(nums) - k + 1)]
        assert s.maxSlidingWindow(nums, k) == expected
