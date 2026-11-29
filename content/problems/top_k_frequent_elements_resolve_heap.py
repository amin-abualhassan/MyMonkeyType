# ---
# id: lc.top-k-frequent-elements.resolve-heap
# title: "Top K Frequent Elements (re-solve: size-k min-heap)"
# kind: problem
# topics: [array, hashing, heap]
# patterns: [top-k, counting]
# structures: [counter, heap]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 347, slug: top-k-frequent-elements}
# complexity: {time: "O(n log k)", space: "O(n)"}
# variant_of: lc.top-k-frequent-elements
# drill_type: resolve
# recall: true
# requires: [heappush, heappop]
# prompt: Re-solve Top K Frequent Elements from a blank editor, in this style - count
#   with a Counter, push (count, value) pairs onto a min-heap and pop whenever it
#   holds more than k; the values left in the heap are the answer.
# notes: The heap's top is the weakest of the current k, so popping it keeps the k
#   most frequent. O(n log k), which beats sorting when k is small; bucket sort is O(n).
# ---
import heapq
import random
from collections import Counter
from typing import List


# @prefill-start
class Solution:
    def topKFrequent(self, nums: List[int], k: int) -> List[int]:
        # @prefill-end
        # @type-start
        count = Counter(nums)
        heap = []
        for num, c in count.items():
            heapq.heappush(heap, (c, num))
            if len(heap) > k:
                heapq.heappop(heap)
        return [num for c, num in heap]


# @type-end


# @tests
def brute_top_counts(nums, k):
    counts = sorted((nums.count(x) for x in set(nums)), reverse=True)
    return counts[:k]


def test_examples():
    s = Solution()
    assert sorted(s.topKFrequent([3, 3, 1, 1, 1, 8], 2)) == [1, 3]
    assert s.topKFrequent([0, -2, -2], 1) == [-2]
    assert sorted(s.topKFrequent([6, 2, 6, 2, 6, 9, 9, 9, 9], 2)) == [6, 9]


def test_edges():
    s = Solution()
    assert s.topKFrequent([4], 1) == [4]
    assert sorted(s.topKFrequent([5, 6, 7], 3)) == [5, 6, 7]
    assert s.topKFrequent([1, 1, 1], 1) == [1]
    assert s.topKFrequent([2, 8, 8, 8, 8, 8], 1) == [8]


def test_random_against_brute():
    rng = random.Random(3471)
    for _ in range(300):
        nums = [rng.randint(-4, 3) for _ in range(rng.randint(1, 10))]
        count = Counter(nums)
        k = rng.randint(1, len(count))
        res = Solution().topKFrequent(nums, k)
        assert len(res) == k
        assert len(set(res)) == k
        got = sorted((count[x] for x in res), reverse=True)
        assert got == brute_top_counts(nums, k)
