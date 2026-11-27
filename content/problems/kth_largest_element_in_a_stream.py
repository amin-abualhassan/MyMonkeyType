# ---
# id: lc.kth-largest-element-in-a-stream
# title: Kth Largest Element In a Stream
# kind: problem
# topics: [heap, design, streaming]
# patterns: [top-k, design]
# structures: [heap]
# difficulty: easy
# sources: [neetcode-150]
# leetcode: {id: 703, slug: kth-largest-element-in-a-stream}
# related: [pattern.top-k-heap, lc.kth-largest-element-in-an-array]
# complexity: {time: "O(n log k) setup, O(log k) per add", space: "O(k)"}
# prompt: Design a class built from k and a starting list of scores. Each call to
#   add(val) records one more score and returns the k-th highest score seen so far,
#   counting repeated values separately. Every add call has at least k scores to
#   rank.
# notes: Keep only the k largest values in a min-heap; its smallest element, heap[0],
#   is the k-th largest. Push the new value and pop once the heap grows past k.
# ---
import heapq
import random
from typing import List


# @prefill-start
class KthLargest:
    # @prefill-end
    # @type-start
    def __init__(self, k: int, nums: List[int]):
        self.k = k
        self.heap = []
        for num in nums:
            self.add(num)

    def add(self, val: int) -> int:
        heapq.heappush(self.heap, val)
        if len(self.heap) > self.k:  # @blank
            heapq.heappop(self.heap)
        return self.heap[0]  # @blank


# @type-end


# @tests
def test_stream():
    s = KthLargest(3, [9, 2, 7, 4])
    assert s.add(5) == 5
    assert s.add(1) == 5
    assert s.add(10) == 7
    assert s.add(8) == 8


def test_starts_short():
    s = KthLargest(2, [6])
    assert s.add(3) == 3
    assert s.add(-1) == 3
    assert s.add(7) == 6


def test_k_one_and_duplicates():
    s = KthLargest(1, [])
    assert s.add(-4) == -4
    assert s.add(-9) == -4
    t = KthLargest(2, [5, 5, 5])
    assert t.add(1) == 5
    assert t.add(6) == 5


def brute_kth(values, k):
    return sorted(values, reverse=True)[k - 1]


def test_random_against_brute():
    rng = random.Random(703)
    for _ in range(300):
        k = rng.randint(1, 5)
        nums = [rng.randint(-9, 9) for _ in range(rng.randint(k - 1, 8))]
        before = nums[:]
        s = KthLargest(k, nums)
        assert nums == before
        seen = nums[:]
        for _ in range(rng.randint(1, 6)):
            val = rng.randint(-9, 9)
            seen.append(val)
            assert s.add(val) == brute_kth(seen, k)
