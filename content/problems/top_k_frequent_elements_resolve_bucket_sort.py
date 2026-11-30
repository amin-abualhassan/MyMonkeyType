# ---
# id: lc.top-k-frequent-elements.resolve-bucket-sort
# title: "Top K Frequent Elements (re-solve: bucket sort by frequency)"
# kind: problem
# topics: [array, hashing, sorting]
# patterns: [top-k, counting]
# structures: [counter, array]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 347, slug: top-k-frequent-elements}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.top-k-frequent-elements
# drill_type: resolve
# recall: true
# forbids: [heapq, most_common, sorted]
# prompt: Re-solve Top K Frequent Elements from a blank editor, in this style - a
#   Counter, then a list of len(nums) + 1 buckets where bucket c holds the values seen
#   c times; walk the buckets from the highest down and stop once k values are in res.
# notes: A count can't exceed n, so n + 1 buckets index every frequency and no sort is
#   needed: O(n). Build the buckets with a comprehension, never [[]] * (n + 1).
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
    counts = {}
    for num in nums:
        counts[num] = counts.get(num, 0) + 1
    return sorted(counts.values(), reverse=True)[:k]


def test_examples():
    s = Solution()
    assert sorted(s.topKFrequent([7, 7, 3, 3, 3, 1], 2)) == [3, 7]
    assert s.topKFrequent([-5, 2, -5, 2, -5], 1) == [-5]
    assert sorted(s.topKFrequent([0, 0, 0, 4, 4, 9, 9, 9, 9], 3)) == [0, 4, 9]


def test_edges():
    s = Solution()
    assert s.topKFrequent([11], 1) == [11]
    assert sorted(s.topKFrequent([3, 1, 2], 3)) == [1, 2, 3]
    assert s.topKFrequent([6, 6, 6, 6, 6], 1) == [6]
    assert s.topKFrequent([2, 5, 5], 1) == [5]


def test_random_against_brute():
    rng = random.Random(3472)
    for _ in range(300):
        nums = [rng.randint(-2, 5) for _ in range(rng.randint(1, 10))]
        count = Counter(nums)
        k = rng.randint(1, len(count))
        res = Solution().topKFrequent(nums, k)
        assert len(res) == k
        assert len(set(res)) == k
        got = sorted((count[x] for x in res), reverse=True)
        assert got == brute_top_counts(nums, k)
