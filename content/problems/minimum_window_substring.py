# ---
# id: lc.minimum-window-substring
# title: Minimum Window Substring
# kind: problem
# topics: [string, hashing]
# patterns: [sliding-window, counting]
# structures: [counter]
# difficulty: hard
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 76, slug: minimum-window-substring}
# complexity: {time: "O(m + n)", space: "O(k)"}
# prompt: Two strings s and t. Return the shortest contiguous piece of s that holds
#   every character of t, counting repeats (t = "xx" needs two x's). Return "" when
#   no such piece exists.
# notes: Count what t still needs and how many characters are missing. Grow the right
#   edge; once nothing is missing, record the window and shrink from the left until a
#   needed character drops out. Surplus characters go negative in the counter.
# ---
from collections import Counter


# @prefill-start
class Solution:
    def minWindow(self, s: str, t: str) -> str:
        # @prefill-end
        # @type-start
        need = Counter(t)
        missing = len(t)
        start, end = 0, float("inf")
        l = 0
        for r, ch in enumerate(s):
            if need[ch] > 0:
                missing -= 1
            need[ch] -= 1
            while missing == 0:
                if r - l < end - start:
                    start, end = l, r
                need[s[l]] += 1
                if need[s[l]] > 0:
                    missing += 1
                l += 1
        return s[start : end + 1] if end != float("inf") else ""


# @type-end


# @tests
import random


def covers(window, t):
    have = Counter(window)
    return all(have[ch] >= n for ch, n in Counter(t).items())


def brute_len(s, t):
    best = None
    for i in range(len(s)):
        for j in range(i + 1, len(s) + 1):
            if covers(s[i:j], t) and (best is None or j - i < best):
                best = j - i
    return best


def test_examples():
    sol = Solution()
    assert sol.minWindow("pqxrzyxq", "xyz") == "zyx"
    assert sol.minWindow("aabcbbca", "abc") == "abc"
    assert sol.minWindow("bbaxab", "ab") == "ba"
    assert sol.minWindow("hello", "hello") == "hello"


def test_repeats_and_no_answer():
    sol = Solution()
    assert sol.minWindow("xyzx", "xx") == "xyzx"
    assert sol.minWindow("abc", "aa") == ""
    assert sol.minWindow("ab", "abc") == ""
    assert sol.minWindow("abc", "d") == ""
    assert sol.minWindow("q", "q") == "q"


def test_against_brute_force():
    sol = Solution()
    rng = random.Random(76)
    for _ in range(300):
        s = "".join(rng.choice("abc") for _ in range(rng.randint(1, 9)))
        t = "".join(rng.choice("abc") for _ in range(rng.randint(1, 3)))
        res = sol.minWindow(s, t)
        best = brute_len(s, t)
        if best is None:
            assert res == ""
        else:
            assert len(res) == best
            assert res in s
            assert covers(res, t)
