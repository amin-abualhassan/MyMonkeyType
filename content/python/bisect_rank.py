# ---
# id: py.bisect-rank
# title: Running ranks with insort and bisect_left
# kind: idiom
# topics: [searching, sorting]
# patterns: [binary-search]
# structures: [array]
# difficulty: medium
# sources: [core]
# related: [py.bisect]
# complexity: {time: "O(n log n) compares plus O(n^2) shifting", space: "O(n)"}
# notes: bisect_left(seen, x) is the rank of x, the number of kept values strictly
#   below it (bisect_right counts those <= x). insort keeps the list sorted but shifts
#   items in O(n) per insert, fine up to about 1e5 values; beyond that use a Fenwick
#   tree.
# ---
import random
from bisect import bisect_left, insort


# @type-start
def count_smaller_after(nums: list[int]) -> list[int]:
    seen = []
    res = []
    for x in reversed(nums):
        res.append(bisect_left(seen, x))  # @blank
        insort(seen, x)  # @blank
    return res[::-1]


# @type-end


# @tests
def test_count_smaller_after():
    assert count_smaller_after([5, 2, 6, 1]) == [2, 1, 1, 0]
    assert count_smaller_after([]) == []
    assert count_smaller_after([7]) == [0]
    assert count_smaller_after([2, 2, 2]) == [0, 0, 0]
    assert count_smaller_after([3, 2, 1]) == [2, 1, 0]
    assert count_smaller_after([-1, -2, 0, -2]) == [2, 0, 1, 0]


def brute_count_smaller_after(nums: list[int]) -> list[int]:
    return [sum(y < x for y in nums[i + 1 :]) for i, x in enumerate(nums)]


def test_random_against_brute():
    rng = random.Random(315)
    for _ in range(300):
        nums = [rng.randint(-5, 5) for _ in range(rng.randint(0, 10))]
        assert count_smaller_after(nums) == brute_count_smaller_after(nums)
