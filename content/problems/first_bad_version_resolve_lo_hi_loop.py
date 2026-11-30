# ---
# id: lc.first-bad-version.resolve-lo-hi-loop
# title: "First Bad Version (re-solve: lo/hi loop)"
# kind: problem
# topics: [searching]
# patterns: [binary-search]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 278, slug: first-bad-version}
# complexity: {time: "O(log n)", space: "O(1)"}
# variant_of: lc.first-bad-version
# drill_type: resolve
# recall: true
# requires: [While]
# prompt: Re-solve First Bad Version from a blank editor, in this style - a lo/hi loop
#   over versions 1..n that runs while lo < hi and keeps a bad mid as a candidate.
# notes: A bad mid may be the answer, so hi = mid (not mid - 1); a good mid is not, so
#   lo = mid + 1. The loop ends when lo == hi, on the first bad version.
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
    return next(v for v in range(1, n + 1) if isBadVersion(v))


def test_ends_of_the_range():
    assert first_bad(1, 1) == 1
    assert first_bad(7, 1) == 1
    assert first_bad(7, 7) == 7
    assert first_bad(8, 5) == 5


def test_calls_stay_logarithmic():
    n = 2**31 - 1
    assert first_bad(n, 2**30) == 2**30
    assert len(calls) <= 32
    assert all(1 <= v <= n for v in calls)


def test_random_against_brute():
    rng = random.Random(2781)
    for _ in range(300):
        n = rng.randint(1, 50)
        bad = rng.randint(1, n)
        got = first_bad(n, bad)
        assert got == brute_first_bad(n)
