# ---
# id: lc.valid-anagram.resolve-two-dicts
# title: "Valid Anagram (re-solve: two dicts counted with .get)"
# kind: problem
# topics: [string, hashing]
# patterns: [counting]
# structures: [hashmap]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 242, slug: valid-anagram}
# complexity: {time: "O(n)", space: "O(1) for a fixed alphabet"}
# variant_of: lc.valid-anagram
# drill_type: resolve
# recall: true
# requires: [get]
# prompt: Re-solve Valid Anagram from a blank editor, in this style - return False on
#   different lengths, then fill two plain dicts with count.get(ch, 0) + 1, one per
#   string, in a single index loop, and compare the dicts.
# notes: Plain dicts and .get need no import and show the counting step by step; it
#   always counts both strings fully instead of stopping at the first surplus letter.
# ---
import random


# @prefill-start
class Solution:
    def isAnagram(self, s: str, t: str) -> bool:
        # @prefill-end
        # @type-start
        if len(s) != len(t):
            return False
        count_s, count_t = {}, {}
        for i in range(len(s)):
            count_s[s[i]] = count_s.get(s[i], 0) + 1
            count_t[t[i]] = count_t.get(t[i], 0) + 1
        return count_s == count_t


# @type-end


# @tests
def brute_is_anagram(s, t):
    rest = list(t)
    for ch in s:
        if ch not in rest:
            return False
        rest.remove(ch)
    return not rest


def test_examples():
    sol = Solution()
    assert sol.isAnagram("stressed", "desserts") is True
    assert sol.isAnagram("night", "thing") is True
    assert sol.isAnagram("apple", "paper") is False


def test_edges():
    sol = Solution()
    assert sol.isAnagram("", "") is True
    assert sol.isAnagram("z", "") is False
    assert sol.isAnagram("aa", "a") is False
    assert sol.isAnagram("abab", "aabb") is True
    assert sol.isAnagram("abcc", "abbc") is False


def test_random_against_brute():
    rng = random.Random(2421)
    for _ in range(300):
        s = "".join(rng.choice("xyz") for _ in range(rng.randint(0, 6)))
        if rng.random() < 0.5:
            t = "".join(rng.sample(s, len(s)))
        else:
            t = "".join(rng.choice("xyz") for _ in range(rng.randint(0, 6)))
        assert Solution().isAnagram(s, t) == brute_is_anagram(s, t)
