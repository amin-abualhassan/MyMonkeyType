# ---
# id: algo.string.kmp
# title: KMP string search (prefix function)
# kind: algorithm
# topics: [string, string-matching]
# patterns: [kmp]
# structures: [string, array]
# difficulty: hard
# sources: [core]
# complexity: {time: "O(n + m)", space: "O(m)"}
# prompt: Return every start index where a non-empty pattern occurs in text,
#   overlaps included, in O(n + m) time.
# notes: pi[i] is the length of the longest proper prefix of s[:i + 1] that is also
#   its suffix. On a mismatch fall back with j = pi[j - 1] instead of restarting;
#   after a full match fall back the same way so overlapping matches are found.
# ---
import random


# @type-start
def prefix_function(s: str) -> list[int]:
    pi = [0] * len(s)
    for i in range(1, len(s)):
        j = pi[i - 1]
        while j > 0 and s[i] != s[j]:
            j = pi[j - 1]
        if s[i] == s[j]:
            j += 1
        pi[i] = j
    return pi


def kmp_search(text: str, pattern: str) -> list[int]:
    pi = prefix_function(pattern)
    res = []
    j = 0
    for i, ch in enumerate(text):
        while j > 0 and ch != pattern[j]:
            j = pi[j - 1]
        if ch == pattern[j]:
            j += 1
        if j == len(pattern):
            res.append(i - j + 1)
            j = pi[j - 1]
    return res


# @type-end


# @tests
def naive(text, pattern):
    m = len(pattern)
    return [i for i in range(len(text) - m + 1) if text[i : i + m] == pattern]


def test_prefix_function():
    assert prefix_function("abacaba") == [0, 0, 1, 0, 1, 2, 3]
    assert prefix_function("aaaa") == [0, 1, 2, 3]
    assert prefix_function("abcd") == [0, 0, 0, 0]
    assert prefix_function("aaab") == [0, 1, 2, 0]
    assert prefix_function("") == []


def test_search():
    assert kmp_search("abxabcabcaby", "abcaby") == [6]
    assert kmp_search("aaaaa", "aa") == [0, 1, 2, 3]
    assert kmp_search("hello", "xyz") == []
    assert kmp_search("", "a") == []
    assert kmp_search("ab", "abc") == []


def test_matches_naive():
    rng = random.Random(1)
    for _ in range(300):
        text = "".join(rng.choice("ab") for _ in range(rng.randint(0, 20)))
        pattern = "".join(rng.choice("ab") for _ in range(rng.randint(1, 4)))
        assert kmp_search(text, pattern) == naive(text, pattern)
