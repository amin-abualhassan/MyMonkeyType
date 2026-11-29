# ---
# id: lc.first-bad-version.resolve-bisect-key
# title: "First Bad Version (re-solve: bisect_left with key= over a range)"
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
# requires: [bisect_left, key=]
# prompt: Re-solve First Bad Version from a blank editor, in this style - one
#   bisect.bisect_left call over range(1, n + 1) with key=isBadVersion, searching for
#   the first True.
# notes: A range is indexable without building a list, and the key maps versions to
#   False...True; bisect_left finds the first True. It returns an index, so add 1.
# ---
import bisect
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
        return bisect.bisect_left(range(1, n + 1), True, key=isBadVersion) + 1


# @type-end


# @tests
def first_bad(n, bad):
    global BAD
    BAD = bad
    calls.clear()
    return Solution().firstBadVersion(n)


def brute_first_bad(n):
    return min(v for v in range(1, n + 1) if isBadVersion(v))


def test_ends_of_the_range():
    assert first_bad(1, 1) == 1
    assert first_bad(2, 1) == 1
    assert first_bad(2, 2) == 2
    assert first_bad(10, 10) == 10


def test_calls_stay_logarithmic():
    n = 2**31 - 1
    assert first_bad(n, n) == n
    assert len(calls) <= 32
    assert first_bad(n, 3) == 3
    assert len(calls) <= 32
    assert all(1 <= v <= n for v in calls)


def test_random_against_brute():
    rng = random.Random(2782)
    for _ in range(300):
        n = rng.randint(1, 50)
        bad = rng.randint(1, n)
        got = first_bad(n, bad)
        assert got == brute_first_bad(n)
