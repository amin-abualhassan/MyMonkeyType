# ---
# id: lc.valid-palindrome.resolve-two-pointers
# title: "Valid Palindrome (re-solve: two pointers with skip loops)"
# kind: problem
# topics: [string]
# patterns: [two-pointers]
# structures: [string]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 125, slug: valid-palindrome}
# complexity: {time: "O(n)", space: "O(1)"}
# variant_of: lc.valid-palindrome
# drill_type: resolve
# recall: true
# requires: [While]
# prompt: Re-solve Valid Palindrome from a blank editor, in this style - l and r from
#   both ends; inner while loops move each one past characters that are not letters
#   or digits, then compare the lowercased pair and step both inward.
# notes: The inner loops need their own l < r guard, or a string of only symbols runs
#   off the end. No cleaned copy, so O(1) extra space.
# ---
import random


# @prefill-start
class Solution:
    def isPalindrome(self, s: str) -> bool:
        # @prefill-end
        # @type-start
        l, r = 0, len(s) - 1
        while l < r:
            while l < r and not s[l].isalnum():
                l += 1
            while l < r and not s[r].isalnum():
                r -= 1
            if s[l].lower() != s[r].lower():
                return False
            l += 1
            r -= 1
        return True


# @type-end


# @tests
def brute_is_palindrome(s):
    cleaned = "".join(ch.lower() for ch in s if ch.isalnum())
    return cleaned == cleaned[::-1]


def test_examples():
    sol = Solution()
    assert sol.isPalindrome("Was it a car or a cat I saw?") is True
    assert sol.isPalindrome("Top spot!") is True
    assert sol.isPalindrome("Race a bike") is False


def test_edges():
    sol = Solution()
    assert sol.isPalindrome("") is True
    assert sol.isPalindrome("?!") is True
    assert sol.isPalindrome("0P") is False
    assert sol.isPalindrome("a.") is True
    assert sol.isPalindrome("--Z9z--") is True
    assert sol.isPalindrome("x-+y") is False


def test_random_against_brute():
    rng = random.Random(1251)
    for _ in range(300):
        half = "".join(rng.choice("xXyY2 -!") for _ in range(rng.randint(0, 5)))
        if rng.random() < 0.5:
            s = half + rng.choice(["", "q", "!"]) + half[::-1].swapcase()
        else:
            s = half + "".join(rng.choice("xXyY2 -!") for _ in range(rng.randint(0, 5)))
        assert Solution().isPalindrome(s) == brute_is_palindrome(s)
