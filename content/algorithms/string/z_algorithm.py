# ---
# id: algo.string.z-algorithm
# title: Z-algorithm (Z-array and pattern search)
# kind: algorithm
# topics: [string, string-matching]
# patterns: [z-function]
# structures: [string, array]
# difficulty: hard
# sources: [core]
# complexity: {time: "O(n + m)", space: "O(n + m)"}
# prompt: z_function(s) returns z where z[i] is the length of the longest common
#   prefix of s and s[i:] (z[0] = 0). z_search(text, pattern) returns every start
#   index of a non-empty pattern in text, overlaps included; neither contains "$".
# notes: Keep the rightmost window [l, r) that matches a prefix of s. Inside it,
#   start from z[i - l] capped at r - i, then extend by comparing characters. To
#   search, run it on pattern + "$" + text: a match ends where z reaches len(pattern).
# related: [algo.string.kmp, algo.string.manacher]
# ---
import random


# @type-start
def z_function(s: str) -> list[int]:
    n = len(s)
    z = [0] * n
    l = r = 0
    for i in range(1, n):
        if i < r:
            z[i] = min(r - i, z[i - l])  # @blank
        while i + z[i] < n and s[z[i]] == s[i + z[i]]:
            z[i] += 1
        if i + z[i] > r:
            l, r = i, i + z[i]  # @blank
    return z


def z_search(text: str, pattern: str) -> list[int]:
    z = z_function(pattern + "$" + text)
    m = len(pattern)
    return [i - m - 1 for i in range(m + 1, len(z)) if z[i] == m]


# @type-end


# @tests
def brute_z(s):
    z = [0] * len(s)
    for i in range(1, len(s)):
        while i + z[i] < len(s) and s[z[i]] == s[i + z[i]]:
            z[i] += 1
    return z


def brute_search(text, pattern):
    m = len(pattern)
    return [i for i in range(len(text) - m + 1) if text[i : i + m] == pattern]


def test_z_function():
    assert z_function("aabxaab") == [0, 1, 0, 0, 3, 1, 0]
    assert z_function("aaaa") == [0, 3, 2, 1]
    assert z_function("abcd") == [0, 0, 0, 0]
    assert z_function("") == []
    assert z_function("x") == [0]


def test_search():
    assert z_search("abxabcabcaby", "abcaby") == [6]
    assert z_search("aaaaa", "aa") == [0, 1, 2, 3]
    assert z_search("hello", "xyz") == []
    assert z_search("", "a") == []
    assert z_search("ab", "abc") == []


def test_matches_brute_force():
    rng = random.Random(109)
    for _ in range(400):
        s = "".join(rng.choice("ab") for _ in range(rng.randint(0, 16)))
        assert z_function(s) == brute_z(s)
        text = "".join(rng.choice("ab") for _ in range(rng.randint(0, 20)))
        pattern = "".join(rng.choice("ab") for _ in range(rng.randint(1, 4)))
        assert z_search(text, pattern) == brute_search(text, pattern)
