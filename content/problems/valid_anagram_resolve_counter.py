# ---
# id: lc.valid-anagram.resolve-counter
# title: "Valid Anagram (re-solve: compare two Counters)"
# kind: problem
# topics: [string, hashing]
# patterns: [counting]
# structures: [counter]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 242, slug: valid-anagram}
# complexity: {time: "O(n)", space: "O(1) for a fixed alphabet"}
# variant_of: lc.valid-anagram
# drill_type: resolve
# recall: true
# requires: [Counter]
# forbids: [For]
# prompt: Re-solve Valid Anagram from a blank editor, in this style - one return line
#   that builds a Counter of each string and compares the two Counters.
# notes: Two Counters are equal exactly when every letter has the same count, so no
#   length check is needed. Shortest to write, but it never stops early.
# ---
import random
from collections import Counter


# @prefill-start
class Solution:
    def isAnagram(self, s: str, t: str) -> bool:
        # @prefill-end
        # @type-start
        return Counter(s) == Counter(t)


# @type-end


# @tests
def brute_is_anagram(s, t):
    return len(s) == len(t) and all(s.count(ch) == t.count(ch) for ch in set(s))


def test_examples():
    sol = Solution()
    assert sol.isAnagram("below", "elbow") is True
    assert sol.isAnagram("rat", "tar") is True
    assert sol.isAnagram("cat", "cut") is False


def test_edges():
    sol = Solution()
    assert sol.isAnagram("", "") is True
    assert sol.isAnagram("", "q") is False
    assert sol.isAnagram("bb", "b") is False
    assert sol.isAnagram("aabb", "abbb") is False


def test_random_against_brute():
    rng = random.Random(2422)
    for _ in range(300):
        s = "".join(rng.choice("mn") for _ in range(rng.randint(0, 7)))
        if rng.random() < 0.5:
            t = "".join(rng.sample(s, len(s)))
        else:
            t = "".join(rng.choice("mn") for _ in range(rng.randint(0, 7)))
        assert Solution().isAnagram(s, t) == brute_is_anagram(s, t)
