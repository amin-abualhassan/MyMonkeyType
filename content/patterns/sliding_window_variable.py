# ---
# id: pattern.sliding-window-variable
# title: Sliding window, variable size (longest run without repeats)
# kind: pattern
# topics: [string, hashing]
# patterns: [sliding-window]
# structures: [string, set]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(n)", space: "O(k) for k distinct characters"}
# prompt: Return the length of the longest substring of s in which no character
#   appears twice.
# notes: Move r forward every step; while the window breaks the rule, shrink it from
#   the left with l; once it is valid again, record r - l + 1. Each index enters and
#   leaves the window once, so the inner while costs O(n) in total.
# related: [pattern.sliding-window-fixed]
# ---
import random


# @type-start
def longest_unique_substring(s: str) -> int:
    seen = set()
    l = res = 0
    for r, ch in enumerate(s):
        while ch in seen:
            seen.remove(s[l])
            l += 1
        seen.add(ch)
        res = max(res, r - l + 1)
    return res


# @type-end


# @tests
def test_longest_unique_substring():
    assert longest_unique_substring("abcdab") == 4
    assert longest_unique_substring("abba") == 2
    assert longest_unique_substring("xyzzyx") == 3
    assert longest_unique_substring("a b c") == 3


def test_edges():
    assert longest_unique_substring("") == 0
    assert longest_unique_substring("q") == 1
    assert longest_unique_substring("zzzz") == 1
    assert longest_unique_substring("qwerty") == 6


def test_matches_brute_force():
    rng = random.Random(11)
    for _ in range(200):
        s = "".join(rng.choice("abcd") for _ in range(rng.randint(0, 12)))
        expected = max(
            (
                j - i
                for i in range(len(s) + 1)
                for j in range(i, len(s) + 1)
                if len(set(s[i:j])) == j - i
            ),
            default=0,
        )
        assert longest_unique_substring(s) == expected
