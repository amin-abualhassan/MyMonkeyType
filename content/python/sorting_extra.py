# ---
# id: py.sorting-extra
# title: Stable multi-pass sorts, exact comparators and heapq.merge
# kind: idiom
# topics: [sorting]
# structures: [list, tuple]
# difficulty: medium
# sources: [core]
# related: [py.sorting]
# items:
#   - id: sort-twice
#     title: Mixed directions by sorting twice
#     tags: [gotcha]
#     complexity: {time: "O(n log n) per pass", space: "O(n)"}
#     notes: The sort is stable, so sort by the secondary key first and the primary key
#       last; each pass gets its own reverse=, which mixes directions when a field (a
#       string) can't be negated. itemgetter(0, 2) builds a tuple key.
#   - id: cmp-fractions
#     title: Exact comparator by cross-multiplying, with cmp_to_key
#     topics: [sorting, math]
#     complexity: {time: "O(n log n)", space: "O(n)"}
#     notes: A comparator returns a negative number when a goes first, like a - b.
#       Comparing p/q with r/s as p * s - r * q (positive denominators) is exact, where
#       float keys can tie or misorder big values.
#   - id: heapq-merge
#     title: Merge sorted iterables lazily with heapq.merge
#     topics: [heap, sorting, iteration]
#     structures: [heap, iterator]
#     related: [lc.merge-k-sorted-lists]
#     complexity: {time: "O(n log k)", space: "O(k)"}
#     notes: heapq.merge lazily yields one sorted stream from already sorted inputs and
#       takes key= and reverse= like sorted. Ties keep input order. It never checks that
#       the inputs are sorted.
# ---
import heapq
import random
from fractions import Fraction
from functools import cmp_to_key
from itertools import count, islice
from operator import itemgetter

players = [("red", "ana", 7), ("blue", "cy", 3), ("red", "bo", 9), ("blue", "al", 3)]
fracs = [(1, 2), (1, 3), (2, 3), (3, 6)]
sorted_lists = [[1, 4, 9], [2, 3, 10], [], [5]]
log_a = [(1, "boot"), (5, "login")]
log_b = [(2, "cron"), (5, "ping"), (8, "halt")]

# @item sort-twice
by_team_points = sorted(players, key=itemgetter(0, 2))
players.sort(key=itemgetter(1), reverse=True)  # @blank
players.sort(key=itemgetter(0))  # @blank


# @item cmp-fractions
def by_value(a: tuple[int, int], b: tuple[int, int]) -> int:
    return a[0] * b[1] - b[0] * a[1]  # @blank


ordered = sorted(fracs, key=cmp_to_key(by_value))

# @item heapq-merge
merged = list(heapq.merge(*sorted_lists))
by_time = list(heapq.merge(log_a, log_b, key=lambda e: e[0]))  # @blank
smallest3 = list(islice(heapq.merge(*sorted_lists), 3))


# @tests
def test_sort_twice():
    assert by_team_points == [
        ("blue", "cy", 3),
        ("blue", "al", 3),
        ("red", "ana", 7),
        ("red", "bo", 9),
    ]
    assert players == [
        ("blue", "cy", 3),
        ("blue", "al", 3),
        ("red", "bo", 9),
        ("red", "ana", 7),
    ]
    ties = [(1, "a"), (1, "b"), (0, "c")]
    assert sorted(ties, key=itemgetter(0), reverse=True) == [
        (1, "a"),
        (1, "b"),
        (0, "c"),
    ]
    wrong = sorted(sorted(ties, key=itemgetter(0)), key=itemgetter(1), reverse=True)
    assert wrong[0] == (0, "c")


def brute_sort(items: list[tuple[int, int]]) -> list[tuple[int, int]]:
    return sorted(items, key=lambda f: Fraction(*f))


def test_cmp_fractions():
    assert ordered == [(1, 3), (1, 2), (3, 6), (2, 3)]
    assert by_value((1, 2), (2, 4)) == 0
    assert by_value((1, 3), (1, 2)) < 0 < by_value((1, 2), (1, 3))
    big = (333333333333333333, 10**18)
    assert big[0] / big[1] == 1 / 3
    assert sorted([(1, 3), big], key=cmp_to_key(by_value)) == [big, (1, 3)]
    assert sorted([], key=cmp_to_key(by_value)) == []


def test_random_against_brute():
    rng = random.Random(41)
    for _ in range(300):
        items = [
            (rng.randint(-9, 9), rng.randint(1, 9)) for _ in range(rng.randint(0, 7))
        ]
        assert sorted(items, key=cmp_to_key(by_value)) == brute_sort(items)


def test_heapq_merge():
    assert merged == [1, 2, 3, 4, 5, 9, 10]
    assert by_time == [(1, "boot"), (2, "cron"), (5, "login"), (5, "ping"), (8, "halt")]
    assert smallest3 == [1, 2, 3]
    assert list(islice(heapq.merge(count(0, 2), count(1, 2)), 5)) == [0, 1, 2, 3, 4]
    assert list(heapq.merge([9, 5], [7, 1], reverse=True)) == [9, 7, 5, 1]
    assert list(heapq.merge([3, 1], [2])) == [2, 3, 1]
    assert list(heapq.merge()) == []
