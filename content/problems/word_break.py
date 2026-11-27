# ---
# id: lc.word-break
# title: Word Break
# kind: problem
# topics: [dp, string, hashing]
# patterns: [dp-1d]
# structures: [string, set]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 139, slug: word-break}
# complexity: {time: "O(n^3)", space: "O(n)"}
# prompt: Decide whether s can be cut into consecutive pieces that each appear in
#   wordDict. A dictionary word may be used any number of times.
# notes: dp[i] says whether the first i characters can be cut; dp[0] = True. The
#   prefix of length i works if some shorter prefix j works and s[j:i] is a word.
#   Greedy longest-match fails, so try every j.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def wordBreak(self, s: str, wordDict: List[str]) -> bool:
        # @prefill-end
        # @type-start
        words = set(wordDict)
        n = len(s)
        dp = [False] * (n + 1)
        dp[0] = True
        for i in range(1, n + 1):
            for j in range(i):
                if dp[j] and s[j:i] in words:  # @blank
                    dp[i] = True
                    break
        return dp[n]


# @type-end


# @tests
def brute_break(s, words):
    if not s:
        return True
    return any(s.startswith(w) and brute_break(s[len(w) :], words) for w in words)


def test_examples():
    sol = Solution()
    assert sol.wordBreak("redbluered", ["red", "blue"]) is True
    assert sol.wordBreak("redblu", ["red", "blue"]) is False
    assert sol.wordBreak("carpet", ["car", "carp", "et"]) is True
    assert sol.wordBreak("abcd", ["a", "abc", "b", "cd"]) is True


def test_edges():
    sol = Solution()
    assert sol.wordBreak("x", ["x"]) is True
    assert sol.wordBreak("x", ["y"]) is False
    assert sol.wordBreak("aaaaab", ["a", "aa", "aaa"]) is False
    assert sol.wordBreak("aaaa", ["aaa"]) is False


def test_random_against_brute():
    sol = Solution()
    rng = random.Random(139)
    for _ in range(300):
        s = "".join(rng.choice("ab") for _ in range(rng.randint(1, 10)))
        words = [
            "".join(rng.choice("ab") for _ in range(rng.randint(1, 3)))
            for _ in range(rng.randint(1, 4))
        ]
        assert sol.wordBreak(s, words) == brute_break(s, words)
