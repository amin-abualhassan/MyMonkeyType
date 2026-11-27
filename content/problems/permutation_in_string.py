# ---
# id: lc.permutation-in-string
# title: Permutation In String
# kind: problem
# topics: [string, hashing]
# patterns: [sliding-window, counting]
# structures: [counter]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 567, slug: permutation-in-string}
# complexity: {time: "O(n)", space: "O(26)"}
# prompt: Two lowercase strings: does some rearrangement of the first one appear as a
#   contiguous block somewhere inside the second one?
# notes: Slide a window of len(s1) over s2 with a Counter: add the entering character,
#   remove the leaving one (deleting zero counts), and compare with s1's Counter.
# ---
import random
from collections import Counter


# @prefill-start
class Solution:
    def checkInclusion(self, s1: str, s2: str) -> bool:
        # @prefill-end
        # @type-start
        k = len(s1)
        need = Counter(s1)
        window = Counter()
        for r, ch in enumerate(s2):
            window[ch] += 1
            if r >= k:
                left = s2[r - k]  # @blank
                window[left] -= 1
                if window[left] == 0:
                    del window[left]
            if window == need:  # @blank
                return True
        return False


# @type-end


# @tests
def brute_check_inclusion(s1, s2):
    k = len(s1)
    target = sorted(s1)
    return any(sorted(s2[i : i + k]) == target for i in range(len(s2) - k + 1))


def test_examples():
    sol = Solution()
    assert sol.checkInclusion("ba", "xxabyy") is True
    assert sol.checkInclusion("abc", "xxacb") is True
    assert sol.checkInclusion("aab", "abba") is False


def test_edges():
    sol = Solution()
    assert sol.checkInclusion("abc", "ab") is False
    assert sol.checkInclusion("a", "a") is True
    assert sol.checkInclusion("a", "") is False
    assert sol.checkInclusion("ab", "a_b") is False
    assert sol.checkInclusion("zz", "zaz") is False


def test_random_against_brute():
    rng = random.Random(567)
    for _ in range(400):
        s1 = "".join(rng.choice("abc") for _ in range(rng.randint(1, 3)))
        s2 = "".join(rng.choice("abc") for _ in range(rng.randint(0, 8)))
        assert Solution().checkInclusion(s1, s2) == brute_check_inclusion(s1, s2)
