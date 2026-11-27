# ---
# id: lc.find-all-anagrams-in-a-string
# title: Find All Anagrams in a String
# kind: problem
# topics: [string, hashing]
# patterns: [sliding-window, counting]
# structures: [counter]
# difficulty: medium
# sources: [grind-75]
# leetcode: {id: 438, slug: find-all-anagrams-in-a-string}
# complexity: {time: "O(n)", space: "O(26)"}
# prompt: Two lowercase strings, a text s and a pattern p: list, in increasing order,
#   every index of s where a block of len(p) characters starts that is a rearrangement
#   of p.
# notes: Fixed-size sliding window with Counters: add s[r], drop s[r - len(p)] once the
#   window is full (deleting zero counts), and record the window's start whenever its
#   Counter equals p's.
# ---
import random
from collections import Counter
from typing import List


# @prefill-start
class Solution:
    def findAnagrams(self, s: str, p: str) -> List[int]:
        # @prefill-end
        # @type-start
        k = len(p)
        need = Counter(p)
        window = Counter()
        res = []
        for r, ch in enumerate(s):
            window[ch] += 1
            if r >= k:
                left = s[r - k]
                window[left] -= 1
                if window[left] == 0:
                    del window[left]
            if window == need:
                res.append(r - k + 1)  # @blank
        return res


# @type-end


# @tests
def brute_find_anagrams(s, p):
    k = len(p)
    target = sorted(p)
    return [i for i in range(len(s) - k + 1) if sorted(s[i : i + k]) == target]


def test_examples():
    sol = Solution()
    assert sol.findAnagrams("xyzzyx", "xyz") == [0, 3]
    assert sol.findAnagrams("abab", "ab") == [0, 1, 2]
    assert sol.findAnagrams("bcaxacb", "abc") == [0, 4]


def test_edges():
    sol = Solution()
    assert sol.findAnagrams("aaaa", "aa") == [0, 1, 2]
    assert sol.findAnagrams("ab", "abc") == []
    assert sol.findAnagrams("", "a") == []
    assert sol.findAnagrams("q", "q") == [0]
    assert sol.findAnagrams("aab", "abb") == []


def test_random_against_brute():
    rng = random.Random(438)
    for _ in range(400):
        p = "".join(rng.choice("abc") for _ in range(rng.randint(1, 3)))
        s = "".join(rng.choice("abc") for _ in range(rng.randint(0, 9)))
        assert Solution().findAnagrams(s, p) == brute_find_anagrams(s, p)
