# ---
# id: lc.kth-largest-element-in-an-array.resolve-nlargest
# title: "Kth Largest Element In An Array (re-solve: heapq.nlargest)"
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
# requires: [nlargest]
# prompt: Re-solve Kth Largest Element in an Array from a blank editor, in this style -
#   one line with heapq.nlargest, taking the last of the k values it returns.
# notes: nlargest(k, nums) returns the k largest in descending order, so [-1] is the
#   k-th. It runs a size-k heap inside; fine to name, but expect to write the heap.
# ---
import heapq
import random
from typing import List


# @prefill-start
class Solution:
    def findKthLargest(self, nums: List[int], k: int) -> int:
        # @prefill-end
        # @type-start
        return heapq.nlargest(k, nums)[-1]


# @type-end


# @tests
def brute_kth_largest(nums, k):
    return sorted(nums)[len(nums) - k]


def test_order_of_nlargest():
    s = Solution()
    assert s.findKthLargest([4, 10, 7], 1) == 10
    assert s.findKthLargest([4, 10, 7], 3) == 4
    assert s.findKthLargest([9, 2, 9, 2], 3) == 2


def test_tiny_and_negative():
    s = Solution()
    assert s.findKthLargest([-3], 1) == -3
    assert s.findKthLargest([-2, -7, 0], 2) == -2
    assert s.findKthLargest([6, 6], 2) == 6


def test_random_against_brute():
    rng = random.Random(2152)
    for _ in range(300):
        nums = [rng.randint(-9, 9) for _ in range(rng.randint(1, 10))]
        k = rng.randint(1, len(nums))
        assert Solution().findKthLargest(nums, k) == brute_kth_largest(nums, k)
