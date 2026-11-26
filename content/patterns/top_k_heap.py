# ---
# id: pattern.top-k-heap
# title: Top-k with a size-k min-heap (k largest)
# kind: pattern
# topics: [heap, sorting]
# patterns: [top-k]
# structures: [heap]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(n log k)", space: "O(k)"}
# prompt: Return the k largest numbers of nums, largest first (all of them if k is
#   larger than len(nums)).
# notes: Keep a min-heap of the best k seen so far: push each item and pop once the
#   size passes k, so the root, the weakest of the kept k, is the one evicted. For
#   the k smallest, push negated values. heapq.nlargest(k, nums) is the one-liner.
# ---
import heapq
import random


# @type-start
def k_largest(nums: list[int], k: int) -> list[int]:
    heap = []
    for x in nums:
        heapq.heappush(heap, x)
        if len(heap) > k:
            heapq.heappop(heap)
    return sorted(heap, reverse=True)


# @type-end


# @tests
def test_k_largest():
    assert k_largest([3, 1, 5, 12, 2, 11], 3) == [12, 11, 5]
    assert k_largest([-1, -7, -3], 2) == [-1, -3]
    assert k_largest([4, 9, 4, 1, 9], 3) == [9, 9, 4]


def test_edges():
    assert k_largest([], 2) == []
    assert k_largest([8], 1) == [8]
    assert k_largest([2, 6, 1], 0) == []
    assert k_largest([2, 6, 1], 5) == [6, 2, 1]
    assert k_largest([4, 4, 4], 2) == [4, 4]


def test_matches_sorting():
    rng = random.Random(29)
    for _ in range(200):
        nums = [rng.randint(-9, 9) for _ in range(rng.randint(0, 12))]
        k = rng.randint(0, 14)
        assert k_largest(nums, k) == sorted(nums, reverse=True)[:k]
