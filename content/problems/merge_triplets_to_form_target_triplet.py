# ---
# id: lc.merge-triplets-to-form-target-triplet
# title: Merge Triplets to Form Target Triplet
# kind: problem
# topics: [array, greedy]
# patterns: [greedy]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 1899, slug: merge-triplets-to-form-target-triplet}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: A merge takes two triplets from the list and overwrites one of them with
#   their position-by-position maximum. After as many merges as you like, can one of
#   the triplets equal target exactly?
# notes: A triplet with any value above target in the same position can never be
#   used, since maxima only grow. Merge every other triplet; the answer is yes exactly
#   when that merged maximum equals target.
# ---
import random
from itertools import combinations
from typing import List


# @prefill-start
class Solution:
    def mergeTriplets(self, triplets: List[List[int]], target: List[int]) -> bool:
        # @prefill-end
        # @type-start
        x, y, z = target
        res = [0, 0, 0]
        for a, b, c in triplets:
            if a <= x and b <= y and c <= z:  # @blank
                res = [max(res[0], a), max(res[1], b), max(res[2], c)]
        return res == target


# @type-end


# @tests
def brute_merge_triplets(triplets, target):
    for k in range(1, len(triplets) + 1):
        for group in combinations(triplets, k):
            if [max(col) for col in zip(*group)] == target:
                return True
    return False


def test_merge_triplets():
    s = Solution()
    assert s.mergeTriplets([[1, 4, 2], [3, 1, 1], [2, 2, 5]], [3, 4, 2])
    assert not s.mergeTriplets([[1, 4, 2], [3, 1, 6]], [3, 4, 2])
    assert s.mergeTriplets([[2, 1, 1], [1, 2, 1], [1, 1, 2], [9, 9, 9]], [2, 2, 2])


def test_edges():
    s = Solution()
    assert s.mergeTriplets([[5, 6, 7]], [5, 6, 7])
    assert not s.mergeTriplets([[5, 6, 7]], [5, 6, 8])
    assert not s.mergeTriplets([[1, 1, 1], [2, 2, 1]], [2, 2, 2])
    assert not s.mergeTriplets([[3, 3, 3]], [2, 2, 2])


def test_random_against_brute():
    rng = random.Random(1899)
    for _ in range(300):
        n = rng.randint(1, 6)
        triplets = [[rng.randint(1, 4) for _ in range(3)] for _ in range(n)]
        target = [rng.randint(1, 4) for _ in range(3)]
        res = Solution().mergeTriplets(triplets, target)
        assert res == brute_merge_triplets(triplets, target)
