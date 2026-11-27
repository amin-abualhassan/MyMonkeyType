# ---
# id: lc.palindrome-partitioning
# title: Palindrome Partitioning
# kind: problem
# topics: [backtracking, recursion, string]
# patterns: [backtracking]
# structures: [list, string]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 131, slug: palindrome-partitioning}
# complexity: {time: "O(n * 2^n)", space: "O(n) besides the output"}
# prompt: Cut a string into consecutive pieces so that every piece reads the same
#   forwards and backwards. Return all the ways to do this, each as the list of its
#   pieces from left to right.
# notes: From each start index try every end; recurse only when s[start:end] is a
#   palindrome. A path is complete when start reaches len(s).
# ---
import random
from itertools import combinations
from typing import List


# @prefill-start
class Solution:
    def partition(self, s: str) -> List[List[str]]:
        # @prefill-end
        # @type-start
        res = []
        path = []

        def backtrack(start: int) -> None:
            if start == len(s):
                res.append(path[:])
                return
            for end in range(start + 1, len(s) + 1):
                piece = s[start:end]
                if piece == piece[::-1]:  # @blank
                    path.append(piece)
                    backtrack(end)
                    path.pop()

        backtrack(0)
        return res


# @type-end


# @tests
def brute_partition(s):
    res = []
    for k in range(len(s)):
        for cuts in combinations(range(1, len(s)), k):
            bounds = [0, *cuts, len(s)]
            pieces = [s[a:b] for a, b in zip(bounds, bounds[1:])]
            if all(p == p[::-1] for p in pieces):
                res.append(pieces)
    return res


def test_partition():
    s = Solution()
    assert sorted(s.partition("noon")) == [
        ["n", "o", "o", "n"],
        ["n", "oo", "n"],
        ["noon"],
    ]
    assert sorted(s.partition("aab")) == [["a", "a", "b"], ["aa", "b"]]


def test_edges():
    s = Solution()
    assert s.partition("z") == [["z"]]
    assert s.partition("xy") == [["x", "y"]]
    assert len(s.partition("aaaa")) == 8
    assert sorted(s.partition("abba")) == [
        ["a", "b", "b", "a"],
        ["a", "bb", "a"],
        ["abba"],
    ]


def test_random_against_brute():
    rng = random.Random(131)
    for _ in range(300):
        s = "".join(rng.choice("ab") for _ in range(rng.randint(1, 8)))
        assert sorted(Solution().partition(s)) == sorted(brute_partition(s))
