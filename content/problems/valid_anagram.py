# ---
# id: lc.valid-anagram
# title: Valid Anagram
# kind: problem
# topics: [string, hashing]
# patterns: [counting]
# structures: [counter]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 242, slug: valid-anagram}
# complexity: {time: "O(n)", space: "O(1) for a fixed alphabet"}
# prompt: Decide whether two strings are made of exactly the same letters, each used
#   the same number of times, only possibly in a different order.
# notes: Different lengths can never match. Count the first string, then count down
#   with the second; a count dropping below zero is a letter the first one lacks.
# ---
import random
from collections import Counter


# @prefill-start
class Solution:
    def isAnagram(self, s: str, t: str) -> bool:
        # @prefill-end
        # @type-start
        if len(s) != len(t):
            return False
        count = Counter(s)
        for ch in t:
            count[ch] -= 1
            if count[ch] < 0:  # @blank
                return False
        return True


# @type-end


# @tests
def brute_is_anagram(s, t):
    return sorted(s) == sorted(t)


def test_examples():
    sol = Solution()
    assert sol.isAnagram("listen", "silent") is True
    assert sol.isAnagram("dusty", "study") is True
    assert sol.isAnagram("hello", "hallo") is False


def test_edges():
    sol = Solution()
    assert sol.isAnagram("", "") is True
    assert sol.isAnagram("a", "ab") is False
    assert sol.isAnagram("ab", "a") is False
    assert sol.isAnagram("aab", "abb") is False
    assert sol.isAnagram("x", "x") is True


def test_random_against_brute():
    rng = random.Random(242)
    for _ in range(400):
        s = "".join(rng.choice("abc") for _ in range(rng.randint(0, 6)))
        if rng.random() < 0.5:
            t = "".join(rng.sample(s, len(s)))
        else:
            t = "".join(rng.choice("abc") for _ in range(rng.randint(0, 6)))
        assert Solution().isAnagram(s, t) == brute_is_anagram(s, t)
