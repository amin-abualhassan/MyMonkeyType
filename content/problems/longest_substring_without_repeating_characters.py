# ---
# id: lc.longest-substring-without-repeating-characters
# title: Longest Substring Without Repeating Characters
# kind: problem
# topics: [string, hashing]
# patterns: [sliding-window]
# structures: [hashmap]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 3, slug: longest-substring-without-repeating-characters}
# complexity: {time: "O(n)", space: "O(alphabet)"}
# prompt: How long is the longest stretch of consecutive characters in a string in
#   which no character occurs twice?
# notes: Slide a window and remember each character's last index. On a repeat, jump l
#   past the earlier copy, but only if that copy is inside the window
#   (last[ch] >= l); otherwise l would move backwards.
# ---
import random


# @prefill-start
class Solution:
    def lengthOfLongestSubstring(self, s: str) -> int:
        # @prefill-end
        # @type-start
        last = {}
        l = 0
        res = 0
        for r, ch in enumerate(s):
            if ch in last and last[ch] >= l:  # @blank
                l = last[ch] + 1
            last[ch] = r
            res = max(res, r - l + 1)
        return res


# @type-end


# @tests
def brute_longest(s):
    best = 0
    for i in range(len(s)):
        for j in range(i, len(s)):
            if len(set(s[i : j + 1])) == j - i + 1:
                best = max(best, j - i + 1)
    return best


def test_examples():
    sol = Solution()
    assert sol.lengthOfLongestSubstring("abcabd") == 4
    assert sol.lengthOfLongestSubstring("xyzxyzw") == 4
    assert sol.lengthOfLongestSubstring(" x ") == 2


def test_edges():
    sol = Solution()
    assert sol.lengthOfLongestSubstring("") == 0
    assert sol.lengthOfLongestSubstring("q") == 1
    assert sol.lengthOfLongestSubstring("zzzz") == 1
    assert sol.lengthOfLongestSubstring("abba") == 2
    assert sol.lengthOfLongestSubstring("tmmzuxt") == 5


def test_random_against_brute():
    rng = random.Random(3)
    for _ in range(400):
        s = "".join(rng.choice("abcd") for _ in range(rng.randint(0, 10)))
        assert Solution().lengthOfLongestSubstring(s) == brute_longest(s)
