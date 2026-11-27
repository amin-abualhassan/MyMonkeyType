# ---
# id: pattern.dp.subsequences
# title: DP on subsequences (counting)
# kind: pattern
# topics: [dp, string]
# patterns: [dp-on-subsequences, dp-1d]
# structures: [string, array]
# difficulty: hard
# sources: [core]
# related: [pattern.dp.lcs]
# items:
#   - id: match-count
#     title: Count the ways t appears as a subsequence of s
#     difficulty: medium
#     complexity: {time: "O(len(s) · len(t))", space: "O(len(t))"}
#     prompt: Return how many different sets of positions in s spell out t when read
#       left to right (an empty t is spelled once).
#     notes: dp[j] counts the ways to spell t[:j] with the characters of s seen so
#       far, dp[0] = 1. For each character of s, walk j downwards so dp[j - 1] still
#       means "before this character", the same trick as the 0/1 knapsack.
#   - id: distinct-count
#     title: Count the distinct non-empty subsequences of s
#     structures: [string, hashmap]
#     complexity: {time: "O(n)", space: "O(alphabet)"}
#     prompt: Return how many different non-empty strings can be formed by deleting
#       some (or no) characters of s without reordering the rest.
#     notes: Appending ch to every subsequence so far doubles the count (empty one
#       included), but the copies that end in ch were already made the last time ch
#       appeared, so subtract the count from just before that time.
# ---
import random
from itertools import combinations


# @item match-count
def count_matches(s: str, t: str) -> int:
    dp = [1] + [0] * len(t)
    for ch in s:
        for j in range(len(t), 0, -1):
            if t[j - 1] == ch:
                dp[j] += dp[j - 1]  # @blank
    return dp[len(t)]


# @item distinct-count
def count_distinct(s: str) -> int:
    total = 1
    last = {}
    for ch in s:
        before = total
        total = 2 * total - last.get(ch, 0)  # @blank
        last[ch] = before  # @blank
    return total - 1


# @tests
def brute_matches(s, t):
    return sum(
        1
        for idx in combinations(range(len(s)), len(t))
        if "".join(s[i] for i in idx) == t
    )


def brute_distinct(s):
    seen = set()
    for size in range(1, len(s) + 1):
        for idx in combinations(range(len(s)), size):
            seen.add("".join(s[i] for i in idx))
    return len(seen)


def test_count_matches():
    assert count_matches("bananas", "ban") == 3
    assert count_matches("aaaa", "aa") == 6
    assert count_matches("abc", "") == 1
    assert count_matches("", "a") == 0
    assert count_matches("ab", "ba") == 0


def test_count_distinct():
    assert count_distinct("abcd") == 15
    assert count_distinct("zzzz") == 4
    assert count_distinct("abca") == 14
    assert count_distinct("") == 0
    assert count_distinct("z") == 1


def test_matches_brute_force():
    rng = random.Random(118)
    for _ in range(300):
        s = "".join(rng.choice("abc") for _ in range(rng.randint(0, 9)))
        t = "".join(rng.choice("abc") for _ in range(rng.randint(0, 3)))
        assert count_matches(s, t) == brute_matches(s, t)
        assert count_distinct(s) == brute_distinct(s)
