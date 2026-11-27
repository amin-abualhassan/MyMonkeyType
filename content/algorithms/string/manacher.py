# ---
# id: algo.string.manacher
# title: Longest palindromic substring (Manacher)
# kind: algorithm
# topics: [string]
# patterns: [manacher]
# structures: [string, array]
# difficulty: hard
# sources: [core]
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: Return the longest substring of s that reads the same both ways (the
#   leftmost one if several tie) in linear time.
# notes: Interleave # so every palindrome has odd length; ^ and $ stop the expansion
#   without bounds checks. Inside the rightmost palindrome found so far, start from
#   the mirror's radius capped at right - i, then expand. Radius p[i] in t is the
#   length in s, starting at (i - p[i]) // 2.
# related: [algo.string.z-algorithm, algo.string.kmp]
# ---
import random


# @type-start
def longest_palindrome(s: str) -> str:
    t = "^#" + "#".join(s) + "#$"
    p = [0] * len(t)
    center = right = 0
    for i in range(1, len(t) - 1):
        if i < right:
            p[i] = min(right - i, p[2 * center - i])  # @blank
        while t[i + p[i] + 1] == t[i - p[i] - 1]:
            p[i] += 1
        if i + p[i] > right:
            center, right = i, i + p[i]  # @blank
    i = max(range(len(t)), key=lambda j: p[j])
    start = (i - p[i]) // 2
    return s[start : start + p[i]]


# @type-end


# @tests
def brute_longest_palindrome(s):
    for length in range(len(s), 0, -1):
        for start in range(len(s) - length + 1):
            sub = s[start : start + length]
            if sub == sub[::-1]:
                return sub
    return ""


def test_odd_and_even():
    assert longest_palindrome("xabacd") == "aba"
    assert longest_palindrome("xyzzyq") == "yzzy"
    assert longest_palindrome("racecars") == "racecar"


def test_edge_cases():
    assert longest_palindrome("") == ""
    assert longest_palindrome("q") == "q"
    assert longest_palindrome("abc") == "a"
    assert longest_palindrome("aaaa") == "aaaa"


def test_leftmost_on_ties():
    assert longest_palindrome("abacdc") == "aba"
    assert longest_palindrome("xxyy") == "xx"


def test_matches_brute_force():
    rng = random.Random(108)
    for _ in range(400):
        s = "".join(rng.choice("abc") for _ in range(rng.randint(0, 14)))
        assert longest_palindrome(s) == brute_longest_palindrome(s)
