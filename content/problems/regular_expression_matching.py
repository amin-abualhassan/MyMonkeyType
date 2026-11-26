# ---
# id: lc.regular-expression-matching
# title: Regular Expression Matching
# kind: problem
# topics: [dp, string, string-matching, recursion]
# patterns: [memoization, dp-2d]
# difficulty: hard
# sources: [neetcode-150]
# leetcode: {id: 10, slug: regular-expression-matching}
# complexity: {time: "O(m * n)", space: "O(m * n)"}
# prompt: Decide whether the pattern p matches all of the string s (not just a part
#   of it). In p, '.' stands for any one character and '*' means zero or more copies
#   of the character just before it; every other character matches only itself.
# notes: dfs(i, j): if p[j + 1] is '*', either skip the starred pair (j + 2) or, when
#   s[i] matches p[j], use up s[i] and stay on j. Look for the '*' before trying a
#   plain one-character match.
# ---
import re
from functools import cache
from itertools import product
from random import Random


# @prefill-start
class Solution:
    def isMatch(self, s: str, p: str) -> bool:
        # @prefill-end
        # @type-start
        @cache
        def dfs(i: int, j: int) -> bool:
            if j == len(p):
                return i == len(s)
            match = i < len(s) and p[j] in (s[i], ".")
            if j + 1 < len(p) and p[j + 1] == "*":
                return dfs(i, j + 2) or (match and dfs(i + 1, j))
            return match and dfs(i + 1, j + 1)

        return dfs(0, 0)


# @type-end


# @tests
def test_matches():
    sol = Solution()
    assert sol.isMatch("abc", "a.c")
    assert sol.isMatch("aaab", "a*b")
    assert sol.isMatch("b", "a*b")
    assert sol.isMatch("xyz", ".*")
    assert sol.isMatch("", "a*b*")
    assert sol.isMatch("ab", ".*b")


def test_no_match():
    sol = Solution()
    assert not sol.isMatch("ab", "a")
    assert not sol.isMatch("abc", "a*")
    assert not sol.isMatch("", ".")
    assert not sol.isMatch("aab", "a.*c")
    assert not sol.isMatch("a", "")


def test_agrees_with_re():
    sol = Solution()
    rng = Random(10)
    tokens = ["a", "b", ".", "a*", "b*", ".*"]
    for _ in range(300):
        p = "".join(rng.choice(tokens) for _ in range(rng.randint(0, 4)))
        for n in range(4):
            for chars in product("ab", repeat=n):
                s = "".join(chars)
                assert sol.isMatch(s, p) == bool(re.fullmatch(p, s))
