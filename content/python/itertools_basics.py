# ---
# id: py.itertools
# title: itertools essentials
# kind: idiom
# topics: [iteration, functional]
# structures: [iterator]
# difficulty: easy
# sources: [core]
# items:
#   - id: accumulate-pairwise
#     title: Prefix sums with accumulate, neighbours with pairwise
#     patterns: [prefix-sum]
#     tags: [python-3.10]
#     notes: With initial=0, accumulate yields n + 1 prefix sums, so sum(nums[i:j]) is
#       prefix[j] - prefix[i]; pass a function such as max for running maxima. pairwise
#       yields the overlapping pairs (a, b).
#   - id: combinatorics
#     title: combinations, permutations and product
#     topics: [combinatorics, iteration]
#     difficulty: medium
#     notes: combinations ignores order (n choose k), permutations keeps it and product
#       is nested loops (repeat=k for k copies). All yield tuples lazily, in input order.
#   - id: groupby-chain
#     title: Runs with groupby, flattening with chain
#     topics: [iteration, string]
#     tags: [gotcha]
#     notes: groupby only groups consecutive equal keys (sort first to group globally),
#       and each group is a one-shot iterator. chain.from_iterable flattens one level.
# ---
from itertools import (
    accumulate,
    chain,
    combinations,
    groupby,
    pairwise,
    permutations,
    product,
)

nums = [3, 1, 4, 1, 5]
letters = "abc"
s = "aaabccdd"
rows = [[1, 2], [3], []]

# @item accumulate-pairwise
prefix = list(accumulate(nums, initial=0))
running_max = list(accumulate(nums, max))
diffs = [b - a for a, b in pairwise(nums)]

# @item combinatorics
pairs = list(combinations(letters, 2))
orders = list(permutations(letters))
two_of = list(permutations(letters, 2))
cells = list(product(range(2), range(3)))
bits = list(product([0, 1], repeat=3))

# @item groupby-chain
runs = [(ch, len(list(g))) for ch, g in groupby(s)]
joined = list(chain([1, 2], [3]))
flat = list(chain.from_iterable(rows))


# @tests
def test_accumulate_pairwise():
    assert prefix == [0, 3, 4, 8, 9, 14]
    assert sum(nums[1:4]) == prefix[4] - prefix[1]
    assert running_max == [3, 3, 4, 4, 5]
    assert diffs == [-2, 3, -3, 4]
    assert list(accumulate([], initial=0)) == [0]
    assert list(pairwise([1])) == []


def test_combinatorics():
    assert pairs == [("a", "b"), ("a", "c"), ("b", "c")]
    assert len(orders) == 6 and orders[0] == ("a", "b", "c")
    assert len(two_of) == 6 and ("b", "a") in two_of
    assert cells[:3] == [(0, 0), (0, 1), (0, 2)] and len(cells) == 6
    assert bits[0] == (0, 0, 0) and bits[-1] == (1, 1, 1) and len(bits) == 8
    assert list(combinations("ab", 3)) == []


def test_groupby_chain():
    assert runs == [("a", 3), ("b", 1), ("c", 2), ("d", 2)]
    assert joined == [1, 2, 3]
    assert flat == [1, 2, 3]
    assert len(list(groupby("abab"))) == 4
    assert len(list(groupby(sorted("abab")))) == 2
    grouped = list(groupby("aab"))
    assert list(grouped[0][1]) == []
