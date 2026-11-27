# ---
# id: lc.partition-labels
# title: Partition Labels
# kind: problem
# topics: [string, greedy, interval, hashing]
# patterns: [greedy, merge-intervals]
# structures: [hashmap]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 763, slug: partition-labels}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: Cut a lowercase string into consecutive pieces so that all copies of any
#   letter land in the same piece, using the largest number of pieces this allows.
#   Return the piece lengths from left to right.
# notes: Record the last index of every letter. Stretch the current piece's end to
#   the last index of each letter you pass; when i reaches end, close the piece.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def partitionLabels(self, s: str) -> List[int]:
        # @prefill-end
        # @type-start
        last = {ch: i for i, ch in enumerate(s)}  # @blank
        res = []
        start = end = 0
        for i, ch in enumerate(s):
            end = max(end, last[ch])  # @blank
            if i == end:
                res.append(end - start + 1)
                start = i + 1
        return res


# @type-end


# @tests
def brute_partition_labels(s):
    cuts = [i for i in range(1, len(s)) if not set(s[:i]) & set(s[i:])]
    bounds = [0, *cuts, len(s)]
    return [b - a for a, b in zip(bounds, bounds[1:])]


def test_partition_labels():
    s = Solution()
    assert s.partitionLabels("abacdcfgf") == [3, 3, 3]
    assert s.partitionLabels("xyzzyx") == [6]
    assert s.partitionLabels("aabbcc") == [2, 2, 2]


def test_edges():
    s = Solution()
    assert s.partitionLabels("q") == [1]
    assert s.partitionLabels("qqqq") == [4]
    assert s.partitionLabels("abc") == [1, 1, 1]
    assert s.partitionLabels("abcax") == [4, 1]


def test_random_against_brute():
    rng = random.Random(763)
    for _ in range(300):
        s = "".join(rng.choice("abcde") for _ in range(rng.randint(1, 10)))
        res = Solution().partitionLabels(s)
        assert res == brute_partition_labels(s)
        assert sum(res) == len(s)
