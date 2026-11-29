# ---
# id: lc.valid-palindrome.resolve-filter-reverse
# title: "Valid Palindrome (re-solve: filter, then compare with the reverse)"
# kind: problem
# topics: [string, slicing]
# structures: [string]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 125, slug: valid-palindrome}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.valid-palindrome
# drill_type: resolve
# recall: true
# requires: [Slice]
# prompt: Re-solve Valid Palindrome from a blank editor, in this style - join the
#   lowercased letters and digits of s into a cleaned string, then compare it with
#   cleaned[::-1].
# notes: Two short lines and hard to get wrong, but the cleaned copy and its reverse
#   cost O(n) extra space, where two pointers need O(1).
# ---
import random


# @prefill-start
class Solution:
    def isPalindrome(self, s: str) -> bool:
        # @prefill-end
        # @type-start
        cleaned = "".join(ch.lower() for ch in s if ch.isalnum())
        return cleaned == cleaned[::-1]


# @type-end


# @tests
def brute_is_palindrome(s):
    chars = [ch.lower() for ch in s if ch.isalnum()]
    return all(chars[i] == chars[-1 - i] for i in range(len(chars) // 2))


def test_examples():
    sol = Solution()
    assert sol.isPalindrome("Madam, in Eden, I'm Adam") is True
    assert sol.isPalindrome("12 3 21") is True
    assert sol.isPalindrome("Not a palindrome") is False


def test_edges():
    sol = Solution()
    assert sol.isPalindrome("") is True
    assert sol.isPalindrome("   ") is True
    assert sol.isPalindrome("Q") is True
    assert sol.isPalindrome("b, A") is False
    assert sol.isPalindrome("1a2") is False


def test_random_against_brute():
    rng = random.Random(1252)
    for _ in range(300):
        half = "".join(rng.choice("pP7q ;") for _ in range(rng.randint(0, 5)))
        if rng.random() < 0.5:
            s = half + rng.choice(["", "7", ";"]) + half[::-1].swapcase()
        else:
            s = half + "".join(rng.choice("pP7q ;") for _ in range(rng.randint(0, 5)))
        assert Solution().isPalindrome(s) == brute_is_palindrome(s)
