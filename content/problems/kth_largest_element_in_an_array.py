# ---
# id: lc.kth-largest-element-in-an-array
# title: Kth Largest Element In An Array
# kind: problem
# topics: [heap, sorting]
# patterns: [top-k]
# structures: [heap]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 215, slug: kth-largest-element-in-an-array}
# related: [algo.search.quickselect, lc.kth-largest-element-in-a-stream]
# complexity: {time: "O(n log k)", space: "O(k)"}
# prompt: Report the value that would sit at position k if the list were sorted from
#   largest to smallest (k = 1 is the maximum, duplicates count separately), ideally
#   without sorting the whole list.
# notes: Heapify the first k values into a min-heap, then let any bigger value replace
#   the top; the top is then the k-th largest. Quickselect gets O(n) on average.
# ---
import heapq
import random
from typing import List


# @prefill-start
class Solution:
    def findKthLargest(self, nums: List[int], k: int) -> int:
        # @prefill-end
        # @type-start
        heap = nums[:k]
        heapq.heapify(heap)
        for num in nums[k:]:
            if num > heap[0]:  # @blank
                heapq.heapreplace(heap, num)
        return heap[0]


# @type-end


# @tests
def test_finds():
    s = Solution()
    assert s.findKthLargest([7, 1, 9, 4, 6], 2) == 7
    assert s.findKthLargest([7, 1, 9, 4, 6], 5) == 1
    assert s.findKthLargest([-3, -8, -1, -5], 3) == -5


def test_edges():
    s = Solution()
    assert s.findKthLargest([11], 1) == 11
    assert s.findKthLargest([4, 4, 4, 2], 3) == 4
    assert s.findKthLargest([5, 3, 5, 1, 3], 4) == 3
    assert s.findKthLargest([2, 9], 1) == 9


def brute_kth_largest(nums, k):
    return sorted(nums, reverse=True)[k - 1]


def test_random_against_brute():
    rng = random.Random(215)
    for _ in range(300):
        nums = [rng.randint(-10, 10) for _ in range(rng.randint(1, 10))]
        k = rng.randint(1, len(nums))
        assert Solution().findKthLargest(nums, k) == brute_kth_largest(nums, k)
