# ---
# id: lc.first-bad-version
# title: First Bad Version
# kind: problem
# topics: [searching]
# patterns: [binary-search]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 278, slug: first-bad-version}
# related: [lc.binary-search, pattern.binary-search-on-answer]
# complexity: {time: "O(log n)", space: "O(1)"}
# prompt: Versions 1..n of a product were released in order, and once a version is
#   broken every later one is broken too. Using as few calls as possible to the
#   provided isBadVersion(v), find the first broken version (at least one is broken).
# notes: Search for the first True: hi = mid keeps a bad mid as a candidate,
#   lo = mid + 1 skips a good one, and the loop runs while lo < hi.
# ---
import random

BAD = 1
calls = []


def isBadVersion(version: int) -> bool:
    calls.append(version)
    return version >= BAD


# @prefill-start
class Solution:
    def firstBadVersion(self, n: int) -> int:
        # @prefill-end
        # @type-start
        lo, hi = 1, n
        while lo < hi:  # @blank
            mid = (lo + hi) // 2
            if isBadVersion(mid):
                hi = mid  # @blank
            else:
                lo = mid + 1
        return lo


# @type-end


# @tests
def first_bad(n, bad):
    global BAD
    BAD = bad
    calls.clear()
    return Solution().firstBadVersion(n)


def brute_first_bad(n):
    for v in range(1, n + 1):
        if isBadVersion(v):
            return v
    return -1


def test_positions():
    assert first_bad(9, 6) == 6
    assert first_bad(9, 1) == 1
    assert first_bad(9, 9) == 9
    assert first_bad(2, 2) == 2
    assert first_bad(1, 1) == 1


def test_logarithmic_calls_on_huge_n():
    n = 2**31 - 1
    assert first_bad(n, n - 3) == n - 3
    assert len(calls) <= 32
    assert first_bad(n, 1) == 1
    assert len(calls) <= 32
    assert all(1 <= v <= n for v in calls)


def test_random_against_brute():
    rng = random.Random(278)
    for _ in range(300):
        n = rng.randint(1, 40)
        bad = rng.randint(1, n)
        got = first_bad(n, bad)
        assert got == brute_first_bad(n)
