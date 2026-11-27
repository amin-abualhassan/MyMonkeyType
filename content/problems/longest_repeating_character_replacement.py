# ---
# id: lc.longest-repeating-character-replacement
# title: Longest Repeating Character Replacement
# kind: problem
# topics: [string, hashing]
# patterns: [sliding-window, counting]
# structures: [counter]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 424, slug: longest-repeating-character-replacement}
# complexity: {time: "O(n)", space: "O(26)"}
# prompt: In a string of uppercase letters you may overwrite at most k characters with
#   any letter you like. What is the length of the longest block of one repeated
#   letter you can end up with?
# notes: A window is fine while its length minus the count of its most common letter
#   is at most k. max_freq never needs to go down: the answer only grows when some
#   letter beats the old maximum.
# ---
import random
from collections import Counter


# @prefill-start
class Solution:
    def characterReplacement(self, s: str, k: int) -> int:
        # @prefill-end
        # @type-start
        count = Counter()
        l = 0
        max_freq = 0
        res = 0
        for r, ch in enumerate(s):
            count[ch] += 1
            max_freq = max(max_freq, count[ch])
            while (r - l + 1) - max_freq > k:  # @blank
                count[s[l]] -= 1
                l += 1
            res = max(res, r - l + 1)
        return res


# @type-end


# @tests
def brute_replacement(s, k):
    best = 0
    for i in range(len(s)):
        for j in range(i + 1, len(s) + 1):
            window = s[i:j]
            if len(window) - max(Counter(window).values()) <= k:
                best = max(best, len(window))
    return best


def test_examples():
    sol = Solution()
    assert sol.characterReplacement("ABBBAC", 1) == 4
    assert sol.characterReplacement("AABCAA", 2) == 6
    assert sol.characterReplacement("ABCD", 0) == 1


def test_edges():
    sol = Solution()
    assert sol.characterReplacement("", 3) == 0
    assert sol.characterReplacement("AAAA", 2) == 4
    assert sol.characterReplacement("AB", 5) == 2
    assert sol.characterReplacement("BAAAB", 0) == 3


def test_random_against_brute():
    rng = random.Random(424)
    for _ in range(400):
        s = "".join(rng.choice("ABC") for _ in range(rng.randint(0, 9)))
        k = rng.randint(0, 3)
        assert Solution().characterReplacement(s, k) == brute_replacement(s, k)
