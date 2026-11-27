# ---
# id: lc.last-stone-weight
# title: Last Stone Weight
# kind: problem
# topics: [heap, simulation]
# patterns: [simulation]
# structures: [heap]
# difficulty: easy
# sources: [neetcode-150]
# leetcode: {id: 1046, slug: last-stone-weight}
# related: [gotcha.max-heap-negation]
# complexity: {time: "O(n log n)", space: "O(n)"}
# prompt: Repeatedly take the two heaviest stones and smash them together. Equal
#   weights destroy each other; otherwise one stone survives whose weight is the
#   difference. Once at most one stone is left, report its weight, or 0 if none
#   remain.
# notes: heapq is a min-heap, so store negated weights. Pop twice, push back the
#   negated difference only when it is not zero.
# ---
import heapq
import random
from typing import List


# @prefill-start
class Solution:
    def lastStoneWeight(self, stones: List[int]) -> int:
        # @prefill-end
        # @type-start
        heap = [-s for s in stones]
        heapq.heapify(heap)
        while len(heap) > 1:
            first = -heapq.heappop(heap)
            second = -heapq.heappop(heap)
            if first != second:
                heapq.heappush(heap, -(first - second))  # @blank
        return -heap[0] if heap else 0


# @type-end


# @tests
def test_smashes():
    s = Solution()
    assert s.lastStoneWeight([3, 8, 5, 1]) == 1
    assert s.lastStoneWeight([10, 4]) == 6
    assert s.lastStoneWeight([9, 3, 3, 2]) == 1


def test_edges():
    s = Solution()
    assert s.lastStoneWeight([7]) == 7
    assert s.lastStoneWeight([4, 4]) == 0
    assert s.lastStoneWeight([2, 2, 2]) == 2
    assert s.lastStoneWeight([1, 1, 1, 1]) == 0


def brute_last_stone(stones):
    stones = sorted(stones)
    while len(stones) > 1:
        first = stones.pop()
        second = stones.pop()
        if first != second:
            stones.append(first - second)
            stones.sort()
    return stones[0] if stones else 0


def test_random_against_brute():
    rng = random.Random(1046)
    for _ in range(300):
        stones = [rng.randint(1, 12) for _ in range(rng.randint(1, 8))]
        assert Solution().lastStoneWeight(stones[:]) == brute_last_stone(stones)
