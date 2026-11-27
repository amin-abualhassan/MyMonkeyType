# ---
# id: lc.longest-palindrome
# title: Longest Palindrome
# kind: problem
# topics: [string, hashing, greedy]
# patterns: [counting, greedy]
# structures: [counter]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 409, slug: longest-palindrome}
# complexity: {time: "O(n)", space: "O(52)"}
# prompt: Using any of the letters of a string, each at most as often as it occurs
#   there, how long is the longest palindrome you could arrange? Case matters: 'A' and
#   'a' are different letters. Return only the length.
# notes: Every letter contributes its count rounded down to an even number. If any
#   letter was left over, one odd letter can sit in the middle for one more.
# ---
import random
from collections import Counter
from itertools import product


# @prefill-start
class Solution:
    def longestPalindrome(self, s: str) -> int:
        # @prefill-end
        # @type-start
        count = Counter(s)
        res = 0
        for c in count.values():
            res += c // 2 * 2  # @blank
        if res < len(s):  # @blank
            res += 1
        return res


# @type-end


# @tests
def brute_longest_palindrome(s):
    counts = list(Counter(s).values())
    best = 0
    for used in product(*(range(c + 1) for c in counts)):
        if sum(u % 2 for u in used) <= 1:
            best = max(best, sum(used))
    return best


def test_examples():
    sol = Solution()
    assert sol.longestPalindrome("aabbbcd") == 5
    assert sol.longestPalindrome("Aa") == 1
    assert sol.longestPalindrome("xxyyzz") == 6


def test_edges():
    sol = Solution()
    assert sol.longestPalindrome("") == 0
    assert sol.longestPalindrome("q") == 1
    assert sol.longestPalindrome("zzzz") == 4
    assert sol.longestPalindrome("aaabbb") == 5


def test_random_against_brute():
    rng = random.Random(409)
    for _ in range(400):
        s = "".join(rng.choice("aAbc") for _ in range(rng.randint(0, 8)))
        assert Solution().longestPalindrome(s) == brute_longest_palindrome(s)
