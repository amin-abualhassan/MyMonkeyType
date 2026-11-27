# ---
# id: lc.valid-palindrome
# title: Valid Palindrome
# kind: problem
# topics: [string]
# patterns: [two-pointers]
# structures: [string]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 125, slug: valid-palindrome}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: Ignoring upper/lower case and skipping every character that is not a letter
#   or a digit, does a phrase read the same forwards and backwards? A phrase with no
#   letters or digits at all counts as a palindrome.
# notes: Two pointers from both ends: step past non-alphanumeric characters on either
#   side, then compare the lowercased characters. No cleaned copy needed.
# ---
import random


# @prefill-start
class Solution:
    def isPalindrome(self, s: str) -> bool:
        # @prefill-end
        # @type-start
        l, r = 0, len(s) - 1
        while l < r:
            if not s[l].isalnum():
                l += 1
            elif not s[r].isalnum():
                r -= 1
            elif s[l].lower() != s[r].lower():  # @blank
                return False
            else:
                l += 1
                r -= 1
        return True


# @type-end


# @tests
def brute_is_palindrome(s):
    cleaned = [ch.lower() for ch in s if ch.isalnum()]
    return cleaned == cleaned[::-1]


def test_examples():
    sol = Solution()
    assert sol.isPalindrome("Never odd or even") is True
    assert sol.isPalindrome("No 'x' in Nixon!") is True
    assert sol.isPalindrome("Step on no cats") is False


def test_edges():
    sol = Solution()
    assert sol.isPalindrome("") is True
    assert sol.isPalindrome(" ,.!") is True
    assert sol.isPalindrome("Ab") is False
    assert sol.isPalindrome("1b1") is True
    assert sol.isPalindrome("a1") is False
    assert sol.isPalindrome(".a,") is True


def test_random_against_brute():
    rng = random.Random(125)
    for _ in range(400):
        half = "".join(rng.choice("aAbB1 ,.") for _ in range(rng.randint(0, 5)))
        if rng.random() < 0.5:
            s = half + rng.choice(["", "x", ","]) + half[::-1].swapcase()
        else:
            s = half + "".join(rng.choice("aAbB1 ,.") for _ in range(rng.randint(0, 5)))
        assert Solution().isPalindrome(s) == brute_is_palindrome(s)
