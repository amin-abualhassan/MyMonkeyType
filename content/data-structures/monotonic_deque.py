# ---
# id: ds.monotonic-deque
# title: Monotonic deque (sliding window maximum)
# kind: data-structure
# topics: [queue, array]
# patterns: [monotonic-deque, sliding-window]
# structures: [monotonic-deque, deque]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(n)", space: "O(k)"}
# prompt: Slide a window of size k across a list of ints from left to right and
#   return the maximum of every full window.
# notes: The deque holds indices with decreasing values. Pop smaller values off the
#   back before appending, drop the front once it leaves the window; the front is
#   always the window maximum.
# ---
from collections import deque


# @type-start
def max_sliding_window(nums: list[int], k: int) -> list[int]:
    res = []
    q = deque()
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


def test_max_sliding_window():
    assert max_sliding_window([4, 2, 12, 3, 8, 1, 7], 3) == [12, 12, 12, 8, 8]
    assert max_sliding_window([1, 2, 3, 4], 2) == [2, 3, 4]
    assert max_sliding_window([5, 4, 3, 2], 2) == [5, 4, 3]


def test_edges():
    assert max_sliding_window([], 3) == []
    assert max_sliding_window([-2, -7, -1], 1) == [-2, -7, -1]
    assert max_sliding_window([3, 1, 2], 3) == [3]
    assert max_sliding_window([2, 2, 2, 2], 2) == [2, 2, 2]


def test_matches_brute_force():
    rng = random.Random(5)
    for _ in range(200):
        nums = [rng.randint(-5, 5) for _ in range(rng.randint(1, 15))]
        k = rng.randint(1, len(nums))
        want = [max(nums[i : i + k]) for i in range(len(nums) - k + 1)]
        assert max_sliding_window(nums, k) == want
