# ---
# id: lc.interleaving-string
# title: Interleaving String
# kind: problem
# topics: [dp, string]
# patterns: [dp-2d]
# structures: [string, matrix]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 97, slug: interleaving-string}
# related: [lc.longest-common-subsequence]
# complexity: {time: "O(m * n)", space: "O(m * n)"}
# prompt: Decide whether s3 can be produced by merging s1 and s2: every character of
#   both strings is used exactly once, and the characters taken from each string
#   keep their original order inside s3.
# notes: dp[i][j] says whether s1[:i] and s2[:j] can form s3[:i + j]. The next
#   character s3[i + j - 1] came from s1 (look at dp[i - 1][j]) or from s2 (look at
#   dp[i][j - 1]). Check the lengths first.
# ---
import random


# @prefill-start
class Solution:
    def isInterleave(self, s1: str, s2: str, s3: str) -> bool:
        # @prefill-end
        # @type-start
        m, n = len(s1), len(s2)
        if m + n != len(s3):
            return False
        dp = [[False] * (n + 1) for _ in range(m + 1)]
        dp[0][0] = True
        for i in range(m + 1):
            for j in range(n + 1):
                if i > 0 and dp[i - 1][j] and s1[i - 1] == s3[i + j - 1]:  # @blank
                    dp[i][j] = True
                if j > 0 and dp[i][j - 1] and s2[j - 1] == s3[i + j - 1]:  # @blank
                    dp[i][j] = True
        return dp[m][n]


# @type-end


# @tests
def all_merges(a, b):
    if not a or not b:
        return {a + b}
    first = {a[0] + rest for rest in all_merges(a[1:], b)}
    second = {b[0] + rest for rest in all_merges(a, b[1:])}
    return first | second


def brute_interleave(s1, s2, s3):
    return s3 in all_merges(s1, s2)


def random_merge(rng, a, b):
    out = []
    i = j = 0
    while i < len(a) or j < len(b):
        if j == len(b) or (i < len(a) and rng.random() < 0.5):
            out.append(a[i])
            i += 1
        else:
            out.append(b[j])
            j += 1
    return "".join(out)


def test_examples():
    s = Solution()
    assert s.isInterleave("ab", "cd", "acbd") is True
    assert s.isInterleave("ab", "cd", "abdc") is False
    assert s.isInterleave("aa", "ab", "aaba") is True
    assert s.isInterleave("abc", "x", "abcxx") is False


def test_edges():
    s = Solution()
    assert s.isInterleave("", "", "q") is False
    assert s.isInterleave("a", "", "a") is True
    assert s.isInterleave("", "b", "a") is False
    assert s.isInterleave("ab", "ba", "abba") is True
    assert s.isInterleave("ab", "ab", "aabb") is True


def test_random_against_brute():
    s = Solution()
    rng = random.Random(97)
    for _ in range(300):
        s1 = "".join(rng.choice("ab") for _ in range(rng.randint(0, 5)))
        s2 = "".join(rng.choice("ab") for _ in range(rng.randint(0, 5)))
        if rng.random() < 0.5:
            s3 = random_merge(rng, s1, s2)
        else:
            s3 = "".join(rng.choice("ab") for _ in range(rng.randint(0, 10)))
        assert s.isInterleave(s1, s2, s3) == brute_interleave(s1, s2, s3)
