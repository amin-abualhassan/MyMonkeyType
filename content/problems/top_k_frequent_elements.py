# ---
# id: lc.top-k-frequent-elements
# title: Top K Frequent Elements
# kind: problem
# topics: [array, hashing, sorting]
# patterns: [top-k, counting]
# structures: [counter, array]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 347, slug: top-k-frequent-elements}
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: Return the k values that occur most often in a list of integers; their order
#   doesn't matter. The answer is unique, so there is never a tie for the last place.
#   Try to beat O(n log n).
# notes: Bucket sort by frequency. Bucket c holds the values seen exactly c times (c is
#   at most n); walk the buckets from the top until k values are collected. A heap of
#   size k gives O(n log k) instead.
# blanks: ["freq[c].append(num)", "range(len(freq) - 1, 0, -1)"]
# ---
import random
from collections import Counter
from typing import List


# @prefill-start
class Solution:
    def topKFrequent(self, nums: List[int], k: int) -> List[int]:
        # @prefill-end
        # @type-start
        count = Counter(nums)
        freq = [[] for _ in range(len(nums) + 1)]
        for num, c in count.items():
            freq[c].append(num)
        res = []
        for c in range(len(freq) - 1, 0, -1):
            for num in freq[c]:
                res.append(num)
                if len(res) == k:
                    return res
        return res


# @type-end


# @tests
def brute_top_counts(nums, k):
    return sorted(Counter(nums).values(), reverse=True)[:k]


def test_examples():
    s = Solution()
    assert sorted(s.topKFrequent([5, 5, 5, 2, 2, 9], 2)) == [2, 5]
    assert s.topKFrequent([-1, -1, 3, 3, 3, 0], 1) == [3]
    assert sorted(s.topKFrequent([4, 1, 4, 1, 4, 7, 1, 4], 2)) == [1, 4]


def test_edges():
    s = Solution()
    assert s.topKFrequent([7], 1) == [7]
    assert sorted(s.topKFrequent([8, 6, 9], 3)) == [6, 8, 9]
    assert s.topKFrequent([2, 2, 2, 2], 1) == [2]
    assert s.topKFrequent([1, 3, 3, 3, 3, 3, 3, 3], 1) == [3]


def test_random_against_brute():
    rng = random.Random(347)
    for _ in range(400):
        nums = [rng.randint(-3, 4) for _ in range(rng.randint(1, 10))]
        count = Counter(nums)
        k = rng.randint(1, len(count))
        res = Solution().topKFrequent(nums, k)
        assert len(res) == k
        assert len(set(res)) == k
        got = sorted((count[x] for x in res), reverse=True)
        assert got == brute_top_counts(nums, k)
