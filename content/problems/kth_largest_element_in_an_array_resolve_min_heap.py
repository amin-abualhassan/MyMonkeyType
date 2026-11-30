# ---
# id: lc.kth-largest-element-in-an-array.resolve-min-heap
# title: "Kth Largest Element In An Array (re-solve: size-k min-heap)"
# kind: problem
# topics: [heap, sorting]
# patterns: [top-k]
# structures: [heap]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 215, slug: kth-largest-element-in-an-array}
# complexity: {time: "O(n log k)", space: "O(k)"}
# variant_of: lc.kth-largest-element-in-an-array
# drill_type: resolve
# recall: true
# requires: [heappush, heappop]
# prompt: Re-solve Kth Largest Element in an Array from a blank editor, in this style -
#   push every number onto a min-heap and pop whenever it holds more than k, so the
#   top is the answer.
# notes: The heap keeps the k largest seen so far and its smallest one is on top. Push
#   then pop is simpler to recall than heapify plus heapreplace; same O(n log k).
# ---
import heapq
import random
from typing import List


# @prefill-start
class Solution:
    def findKthLargest(self, nums: List[int], k: int) -> int:
        # @prefill-end
        # @type-start
        heap = []
        for num in nums:
            heapq.heappush(heap, num)
            if len(heap) > k:  # @blank
                heapq.heappop(heap)
        return heap[0]


# @type-end


# @tests
def brute_kth_largest(nums, k):
    rest = list(nums)
    for _ in range(k - 1):
        rest.remove(max(rest))
    return max(rest)


def test_k_extremes():
    s = Solution()
    assert s.findKthLargest([3, 8, 2, 6], 1) == 8
    assert s.findKthLargest([3, 8, 2, 6], 4) == 2
    assert s.findKthLargest([3, 8, 2, 6], 2) == 6


def test_duplicates_and_negatives():
    s = Solution()
    assert s.findKthLargest([5, 5, 5], 2) == 5
    assert s.findKthLargest([1, 7, 7, 3], 3) == 3
    assert s.findKthLargest([-6, -1, -4], 2) == -4
    assert s.findKthLargest([0], 1) == 0


def test_random_against_brute():
    rng = random.Random(2151)
    for _ in range(300):
        nums = [rng.randint(-9, 9) for _ in range(rng.randint(1, 10))]
        k = rng.randint(1, len(nums))
        assert Solution().findKthLargest(nums, k) == brute_kth_largest(nums, k)
