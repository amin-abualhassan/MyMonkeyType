# ---
# id: lc.koko-eating-bananas
# title: Koko Eating Bananas
# kind: problem
# topics: [array, searching]
# patterns: [binary-search-on-answer]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 875, slug: koko-eating-bananas}
# related: [pattern.binary-search-on-answer]
# complexity: {time: "O(n log max(piles))", space: "O(1)"}
# prompt: Piles of bananas must all be eaten within h hours, where h is at least the
#   number of piles. Each hour the eater picks one pile and eats up to k bananas from
#   it (less if fewer remain; leftover time that hour is wasted). Find the smallest
#   whole k that finishes in time.
# notes: Hours needed only drop as k grows, so binary search k in [1, max(piles)] for
#   the first speed that fits; one pile takes ceil(p / k) = (p + k - 1) // k hours.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def minEatingSpeed(self, piles: List[int], h: int) -> int:
        # @prefill-end
        # @type-start
        lo, hi = 1, max(piles)
        while lo < hi:
            mid = (lo + hi) // 2
            hours = sum((p + mid - 1) // mid for p in piles)  # @blank
            if hours <= h:  # @blank
                hi = mid
            else:
                lo = mid + 1
        return lo


# @type-end


# @tests
def brute_min_speed(piles, h):
    k = 1
    while sum(-(-p // k) for p in piles) > h:
        k += 1
    return k


def test_examples():
    s = Solution()
    assert s.minEatingSpeed([4, 9, 5, 12], 7) == 5
    assert s.minEatingSpeed([25, 8, 14], 6) == 9
    assert s.minEatingSpeed([10, 10], 5) == 5


def test_edges():
    s = Solution()
    assert s.minEatingSpeed([4, 9, 5, 12], 4) == 12
    assert s.minEatingSpeed([4, 9, 5, 12], 100) == 1
    assert s.minEatingSpeed([1], 1) == 1
    assert s.minEatingSpeed([17], 3) == 6
    assert s.minEatingSpeed([1_000_000_000], 2) == 500_000_000


def test_random_against_brute():
    s = Solution()
    rng = random.Random(875)
    for _ in range(300):
        piles = [rng.randint(1, 20) for _ in range(rng.randint(1, 6))]
        h = rng.randint(len(piles), len(piles) + 15)
        assert s.minEatingSpeed(piles, h) == brute_min_speed(piles, h)
