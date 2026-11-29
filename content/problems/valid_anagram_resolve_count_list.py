# ---
# id: lc.valid-anagram.resolve-count-list
# title: "Valid Anagram (re-solve: one 26-slot list with +1 and -1)"
# kind: problem
# topics: [string, hashing]
# patterns: [counting]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 242, slug: valid-anagram}
# complexity: {time: "O(n)", space: "O(1)"}
# variant_of: lc.valid-anagram
# drill_type: resolve
# recall: true
# requires: [ord]
# prompt: Re-solve Valid Anagram from a blank editor, in this style - one 26-slot
#   count list, +1 for each letter of s and -1 for each letter of t, then check that
#   every slot is back to zero.
# notes: A fixed list indexed by ord(ch) - ord("a") is truly O(1) space and avoids
#   hashing, but it only works for lowercase English letters.
# ---
import random


# @prefill-start
class Solution:
    def isAnagram(self, s: str, t: str) -> bool:
        # @prefill-end
        # @type-start
        if len(s) != len(t):
            return False
        count = [0] * 26
        for i in range(len(s)):
            count[ord(s[i]) - ord("a")] += 1
            count[ord(t[i]) - ord("a")] -= 1
        return all(c == 0 for c in count)


# @type-end


# @tests
def brute_is_anagram(s, t):
    return sorted(s) == sorted(t)


def test_examples():
    sol = Solution()
    assert sol.isAnagram("earth", "heart") is True
    assert sol.isAnagram("inch", "chin") is True
    assert sol.isAnagram("moon", "mono") is True
    assert sol.isAnagram("seat", "sear") is False


def test_edges():
    sol = Solution()
    assert sol.isAnagram("", "") is True
    assert sol.isAnagram("a", "") is False
    assert sol.isAnagram("az", "za") is True
    assert sol.isAnagram("zzy", "zyy") is False


def test_random_against_brute():
    rng = random.Random(2423)
    for _ in range(300):
        s = "".join(rng.choice("ayz") for _ in range(rng.randint(0, 6)))
        if rng.random() < 0.5:
            t = "".join(rng.sample(s, len(s)))
        else:
            t = "".join(rng.choice("ayz") for _ in range(rng.randint(0, 6)))
        assert Solution().isAnagram(s, t) == brute_is_anagram(s, t)
