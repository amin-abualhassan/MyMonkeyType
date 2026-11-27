# ---
# id: py.itertools-extra
# title: islice, zip_longest, starmap and combinations_with_replacement
# kind: idiom
# topics: [iteration, functional]
# structures: [iterator]
# difficulty: easy
# sources: [core]
# related: [py.itertools]
# items:
#   - id: islice
#     title: Take or skip items of a generator with islice
#     structures: [iterator, generator]
#     notes: islice(it, stop) and islice(it, start, stop) slice any iterator lazily, so
#       they work on infinite generators; stop=None means "to the end". It consumes
#       what it skips and rejects negative indices.
#   - id: zip-longest
#     title: Pair uneven sequences with zip_longest
#     tags: [gotcha]
#     notes: zip stops at the shortest input; zip_longest runs to the longest and pads
#       the missing values with fillvalue (None by default). zip_longest(*rows) reads
#       the columns of a ragged grid.
#   - id: starmap
#     title: Unpack argument tuples with starmap
#     notes: starmap(f, pairs) calls f(*p) for each tuple p; map(f, xs, ys) is the same
#       for parallel lists. sum(starmap(mul, zip(a, b))) is a dot product.
#   - id: with-replacement
#     title: Multisets with combinations_with_replacement
#     topics: [combinatorics, iteration]
#     difficulty: medium
#     notes: Like combinations, but each element can be picked again. Tuples come out in
#       non-decreasing input order with no reorderings, C(n + k - 1, k) of them.
# ---
import math
from itertools import combinations_with_replacement, count, islice, starmap, zip_longest
from operator import mul


def squares():
    for n in count():
        yield n * n


lines = iter(["name,age", "ana,30", "bo,25"])
w1, w2 = "abc", "pqrst"
ragged = [[1, 2, 3], [4], [5, 6]]
a, b = [1, 2, 3], [4, 5, 6]
rects = [(2, 3), (4, 5)]
points = [(3, 4), (1, 1), (-2, 0)]
coins = [1, 2, 3]

# @item islice
first5 = list(islice(squares(), 5))
middle = list(islice(squares(), 2, 6))
tenth = next(islice(squares(), 9, None))
body = list(islice(lines, 1, None))  # @blank

# @item zip-longest
merged = "".join(x + y for x, y in zip_longest(w1, w2, fillvalue=""))
col_sums = [sum(col) for col in zip_longest(*ragged, fillvalue=0)]  # @blank
padded = list(zip_longest("ab", [1]))

# @item starmap
dot = sum(starmap(mul, zip(a, b)))  # @blank
areas = list(starmap(mul, rects))
farthest = max(starmap(lambda x, y: x * x + y * y, points))

# @item with-replacement
ways = [c for c in combinations_with_replacement(coins, 3) if sum(c) == 6]
rolls = list(combinations_with_replacement(range(1, 7), 2))
scoops = ["".join(c) for c in combinations_with_replacement("vc", 2)]


# @tests
def test_islice():
    assert first5 == [0, 1, 4, 9, 16]
    assert middle == [4, 9, 16, 25]
    assert tenth == 81
    assert body == ["ana,30", "bo,25"]
    assert list(islice([], 3)) == []
    assert list(islice([1, 2], 5)) == [1, 2]
    it = iter(range(10))
    assert list(islice(it, 3)) == [0, 1, 2]
    assert next(it) == 3
    try:
        islice(squares(), -1)
        raised = False
    except ValueError:
        raised = True
    assert raised


def test_zip_longest():
    assert merged == "apbqcrst"
    assert col_sums == [10, 8, 3]
    assert padded == [("a", 1), ("b", None)]
    assert list(zip(w1, w2)) == [("a", "p"), ("b", "q"), ("c", "r")]
    assert list(zip_longest([], [], fillvalue=0)) == []
    assert list(zip_longest()) == []


def test_starmap():
    assert dot == 32
    assert dot == sum(map(mul, a, b))
    assert areas == [6, 20]
    assert farthest == 25
    assert list(starmap(pow, [(2, 5), (3, 2)])) == [32, 9]
    assert list(starmap(mul, [])) == []


def test_with_replacement():
    assert ways == [(1, 2, 3), (2, 2, 2)]
    assert len(rolls) == 21 == math.comb(6 + 2 - 1, 2)
    assert (3, 3) in rolls and (4, 2) not in rolls
    assert all(x <= y for x, y in rolls)
    assert scoops == ["vv", "vc", "cc"]
    assert list(combinations_with_replacement([], 2)) == []
    assert list(combinations_with_replacement("ab", 0)) == [()]
