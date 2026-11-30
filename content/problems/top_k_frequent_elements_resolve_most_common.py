# ---
# id: lc.top-k-frequent-elements.resolve-most-common
# title: "Top K Frequent Elements (re-solve: Counter.most_common)"
# kind: problem
# topics: [array, hashing, collections]
# patterns: [top-k, counting]
# structures: [counter]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 347, slug: top-k-frequent-elements}
# complexity: {time: "O(n log k)", space: "O(n)"}
# variant_of: lc.top-k-frequent-elements
# drill_type: resolve
# recall: true
# requires: [most_common]
# prompt: Re-solve Top K Frequent Elements from a blank editor, in this style - build
#   a Counter and return the values from its most_common(k) pairs.
# notes: most_common(k) returns (value, count) pairs, so keep only the values. It uses
#   a heap inside; fine in practice, but an interviewer may ask for the heap or buckets.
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
        return [num for num, _ in count.most_common(k)]


# @type-end


# @tests
def brute_top_counts(nums, k):
    counts = sorted((nums.count(x) for x in set(nums)), reverse=True)
    return counts[:k]


def test_examples():
    s = Solution()
    assert sorted(s.topKFrequent([2, 2, 2, 5, 5, 1], 2)) == [2, 5]
    assert s.topKFrequent([-3, 8, 8], 1) == [8]
    assert sorted(s.topKFrequent([1, 2, 1, 2, 1, 3, 4, 4, 4, 4], 2)) == [1, 4]


def test_edges():
    s = Solution()
    assert s.topKFrequent([0], 1) == [0]
    assert sorted(s.topKFrequent([9, -9], 2)) == [-9, 9]
    assert s.topKFrequent([4, 4, 4, 4], 1) == [4]


def test_random_against_brute():
    rng = random.Random(3473)
    for _ in range(300):
        nums = [rng.randint(-3, 3) for _ in range(rng.randint(1, 10))]
        count = Counter(nums)
        k = rng.randint(1, len(count))
        res = Solution().topKFrequent(nums, k)
        assert len(res) == k
        assert len(set(res)) == k
        got = sorted((count[x] for x in res), reverse=True)
        assert got == brute_top_counts(nums, k)
