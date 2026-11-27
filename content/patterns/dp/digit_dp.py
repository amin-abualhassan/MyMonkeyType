# ---
# id: pattern.dp.digit-dp
# title: Digit DP (count numbers up to n with no two equal adjacent digits)
# kind: pattern
# topics: [dp, math]
# patterns: [digit-dp, memoization]
# difficulty: hard
# sources: [core]
# complexity: {time: "O(d · 10^2) for d digits", space: "O(d · 10)"}
# prompt: Count the integers x with 1 <= x <= n whose decimal form never has the
#   same digit twice in a row (n >= 0, up to about 10^18).
# notes: Build the number digit by digit from the left. tight means every digit so
#   far equals n's, so this digit is capped at digits[i]; started means a non-zero
#   digit was placed, so leading zeros don't count as repeats. For a range [lo, hi]
#   return f(hi) - f(lo - 1).
# related: [pattern.dp.memo-dfs]
# ---
import random
from functools import cache


# @type-start
def count_no_equal_adjacent(n: int) -> int:
    digits = list(map(int, str(n)))

    @cache
    def dfs(i: int, prev: int, tight: bool, started: bool) -> int:
        if i == len(digits):
            return int(started)
        limit = digits[i] if tight else 9  # @blank
        res = 0
        for d in range(limit + 1):
            if started and d == prev:
                continue
            res += dfs(i + 1, d, tight and d == limit, started or d != 0)  # @blank
        return res

    return dfs(0, -1, True, False)


# @type-end


# @tests
def brute_count(n):
    res = 0
    for x in range(1, n + 1):
        s = str(x)
        if all(a != b for a, b in zip(s, s[1:])):
            res += 1
    return res


def test_small_values():
    assert count_no_equal_adjacent(9) == 9
    assert count_no_equal_adjacent(11) == 10
    assert count_no_equal_adjacent(100) == 90
    assert count_no_equal_adjacent(101) == 91


def test_edge_cases():
    assert count_no_equal_adjacent(0) == 0
    assert count_no_equal_adjacent(1) == 1
    assert count_no_equal_adjacent(10) == 10
    assert count_no_equal_adjacent(22) == 20


def test_huge_n_and_range():
    assert count_no_equal_adjacent(10**18 - 1) == sum(9**k for k in range(1, 19))
    lo, hi = 50, 120
    expected = brute_count(hi) - brute_count(lo - 1)
    assert count_no_equal_adjacent(hi) - count_no_equal_adjacent(lo - 1) == expected


def test_matches_brute_force():
    rng = random.Random(115)
    for _ in range(200):
        n = rng.randint(0, 3000)
        assert count_no_equal_adjacent(n) == brute_count(n)
