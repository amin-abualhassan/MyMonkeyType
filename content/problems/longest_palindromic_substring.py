# ---
# id: lc.longest-palindromic-substring
# title: Longest Palindromic Substring
# kind: problem
# topics: [string, dp]
# patterns: [two-pointers]
# structures: [string]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 5, slug: longest-palindromic-substring}
# related: [lc.palindromic-substrings]
# complexity: {time: "O(n^2)", space: "O(1)"}
# prompt: Return the longest contiguous piece of s that reads the same forwards and
#   backwards. When several pieces share the maximum length, any of them is fine.
# notes: Every palindrome has a centre: a character (odd length) or the gap between
#   two (even length). Expand from all 2n - 1 centres while the ends match; the
#   palindrome found is s[l + 1 : r] once the loop stops.
# ---
import random


# @prefill-start
class Solution:
    def longestPalindrome(self, s: str) -> str:
        # @prefill-end
        # @type-start
        def expand(l: int, r: int) -> str:
            while l >= 0 and r < len(s) and s[l] == s[r]:  # @blank
                l -= 1
                r += 1
            return s[l + 1 : r]

        res = ""
        for i in range(len(s)):
            res = max(res, expand(i, i), expand(i, i + 1), key=len)  # @blank
        return res


# @type-end


# @tests
def brute_longest_len(s):
    best = 0
    for i in range(len(s)):
        for j in range(i + 1, len(s) + 1):
            if s[i:j] == s[i:j][::-1]:
                best = max(best, j - i)
    return best


def check(s, res):
    assert res in s
    assert res == res[::-1]
    assert len(res) == brute_longest_len(s)


def test_examples():
    sol = Solution()
    assert sol.longestPalindrome("racecars") == "racecar"
    assert sol.longestPalindrome("xabay") == "aba"
    assert sol.longestPalindrome("noonmadam") == "madam"
    assert sol.longestPalindrome("abba") == "abba"


def test_edges():
    sol = Solution()
    assert sol.longestPalindrome("") == ""
    assert sol.longestPalindrome("q") == "q"
    assert sol.longestPalindrome("aaaa") == "aaaa"
    assert len(sol.longestPalindrome("abcd")) == 1
    assert sol.longestPalindrome("xyzzyq") == "yzzy"


def test_random_against_brute():
    sol = Solution()
    rng = random.Random(5)
    for _ in range(300):
        s = "".join(rng.choice("abc") for _ in range(rng.randint(0, 10)))
        check(s, sol.longestPalindrome(s))
