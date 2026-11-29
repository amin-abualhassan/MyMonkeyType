# ---
# id: drill.itertools
# title: itertools and friends
# kind: drill
# topics: [itertools, combinatorics]
# difficulty: medium
# notes: Running totals, combinations, grouping, flattening and lazy slicing. Every
#   itertools name is imported directly (from itertools import ...).
# items:
#   - id: running-sum
#     title: Running totals with accumulate
#     drill_type: write
#     difficulty: easy
#     prompt: List the running totals of `nums` with `accumulate`.
#     expect: "[3, 4, 8, 9]"
#     notes: One pass, O(n); the output has as many values as the input.
#   - id: prefix-sums
#     title: Prefix sums with a leading zero
#     drill_type: write
#     difficulty: medium
#     prompt: Set `prefix` to the prefix sums of `nums` with a leading 0, using
#       `accumulate` alone (no unpacking or concatenation).
#     check: "prefix == [0, 3, 4, 8, 9] and nums == [3, 1, 4, 1]"
#     notes: "`initial=0` gives n + 1 entries, so `sum(nums[i:j])` is `prefix[j] -
#       prefix[i]`."
#   - id: running-max
#     title: Running maximum with accumulate
#     drill_type: write
#     difficulty: medium
#     prompt: List the running maximum of `nums` with `accumulate`.
#     expect: "[3, 3, 5, 5, 7]"
#     notes: The optional second argument replaces addition with any two-argument
#       function, such as `max`.
#   - id: pairs-combinations
#     title: Unordered pairs with combinations
#     drill_type: write
#     difficulty: easy
#     prompt: List every unordered pair of distinct items from `items` with
#       `combinations`.
#     expect: "[('a', 'b'), ('a', 'c'), ('b', 'c')]"
#     notes: Input order is kept and no item pairs with itself; n choose 2 pairs.
#   - id: permutations-join
#     title: Every ordering of a string
#     drill_type: write
#     difficulty: medium
#     prompt: List every ordering of the letters of `s` as strings, with
#       `permutations` and a list comprehension.
#     expect: "['abc', 'acb', 'bac', 'bca', 'cab', 'cba']"
#     notes: Each permutation is a tuple of letters, so join it back into a string; n!
#       orderings.
#   - id: combinations-vs-permutations
#     title: How many combinations and permutations
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       len(list(combinations(range(5), 3))), len(list(permutations(range(5), 3)))
#       ```
#     expect: "(10, 60)"
#     notes: 5 choose 3 is 10 when order doesn't matter; 5 * 4 * 3 is 60 ordered
#       picks.
#   - id: product-repeat
#     title: Every bit string with product
#     drill_type: write
#     difficulty: medium
#     prompt: List every 3-character string of 0s and 1s, in order, with `product` and
#       its `repeat` argument.
#     expect: "['000', '001', '010', '011', '100', '101', '110', '111']"
#     notes: product with repeat=3 is three nested loops over the same input, the last
#       one changing fastest.
#   - id: run-lengths
#     title: Run-length encoding with groupby
#     drill_type: write
#     difficulty: medium
#     prompt: Run-length encode `s` as a list of (char, run length) pairs with
#       `groupby`.
#     expect: "[('a', 2), ('b', 3), ('a', 2), ('c', 1)]"
#     notes: groupby groups runs of equal neighbours; each group is an iterator, so
#       count it with `len(list(g))`.
#   - id: groupby-unsorted
#     title: groupby needs sorted input
#     drill_type: fix
#     difficulty: hard
#     prompt: |-
#       This should group `words` by first letter, but some words go missing.
#       Fix it.
#       ```python
#       groups = {k: list(g) for k, g in groupby(words, key=lambda w: w[0])}
#       ```
#     check: "groups == {'a': ['apple', 'avocado'], 'b': ['bean', 'berry']} and words
#       == ['apple', 'bean', 'avocado', 'berry']"
#     notes: groupby only merges neighbours, so a later run of the same key overwrites
#       the earlier one; sort first.
#   - id: chain-flatten
#     title: Flatten with chain.from_iterable
#     drill_type: translate
#     difficulty: easy
#     prompt: |-
#       Rewrite with `chain.from_iterable`.
#       ```python
#       flat = [x for sub in lists for x in sub]
#       ```
#     check: "flat == [1, 2, 3, 4, 5]"
#     notes: It flattens one level lazily and, unlike `chain(*lists)`, never unpacks
#       the outer list.
#   - id: islice-first
#     title: First items of a generator
#     drill_type: write
#     difficulty: easy
#     prompt: Take the first 5 values of the generator `gen` as a list, with `islice`.
#     expect: "[0, 1, 4, 9, 16]"
#     notes: Generators can't be sliced with `[:5]`; islice takes only what it needs.
#   - id: zip-longest-fill
#     title: Pairing lists of different lengths
#     drill_type: write
#     difficulty: medium
#     prompt: Pair up `a` and `b` item by item, padding the shorter one with 0, with
#       `zip_longest`.
#     expect: "[(1, 10), (2, 20), (3, 0)]"
#     notes: zip stops at the shortest input; zip_longest pads with `fillvalue`
#       (default None).
#   - id: count-next
#     title: First missing number with count
#     drill_type: write
#     difficulty: medium
#     prompt: Find the smallest non-negative integer missing from `seen`, with `next`
#       over `count`.
#     expect: "3"
#     notes: count() counts up forever; `next` on a generator returns the first match
#       and stops.
#   - id: cycle-islice
#     title: Repeating a list with cycle
#     drill_type: write
#     difficulty: easy
#     prompt: List the first 7 values of `colors` repeated forever, with `cycle` and
#       `islice`.
#     expect: "['red', 'green', 'blue', 'red', 'green', 'blue', 'red']"
#     notes: cycle never ends, so always cap it with islice (or a break).
#   - id: pairwise-diffs
#     title: Neighbour differences with pairwise
#     drill_type: write
#     difficulty: medium
#     prompt: List the difference between each item of `nums` and the one before it,
#       with `pairwise`.
#     expect: "[3, 5, 7]"
#     notes: pairwise (Python 3.10+) yields overlapping neighbour pairs, like
#       `zip(nums, nums[1:])`.
# ---
from itertools import (
    accumulate,
    chain,
    combinations,
    count,
    cycle,
    groupby,
    islice,
    pairwise,
    permutations,
    product,
    zip_longest,
)

# @item running-sum
# @setup
nums = [3, 1, 4, 1]
# @answer
list(accumulate(nums))

# @item prefix-sums
# @setup
nums = [3, 1, 4, 1]
# @answer
prefix = list(accumulate(nums, initial=0))

# @item running-max
# @setup
nums = [3, 1, 5, 2, 7]
# @answer
list(accumulate(nums, max))

# @item pairs-combinations
# @setup
items = ["a", "b", "c"]
# @answer
list(combinations(items, 2))

# @item permutations-join
# @setup
s = "abc"
# @answer
["".join(p) for p in permutations(s)]

# @item combinations-vs-permutations
(10, 60)

# @item product-repeat
["".join(p) for p in product("01", repeat=3)]

# @item run-lengths
# @setup
s = "aabbbaac"
# @answer
[(k, len(list(g))) for k, g in groupby(s)]
# @alt
[(k, sum(1 for _ in g)) for k, g in groupby(s)]

# @item groupby-unsorted
# @setup
words = ["apple", "bean", "avocado", "berry"]
# @answer
groups = {k: list(g) for k, g in groupby(sorted(words), key=lambda w: w[0])}

# @item chain-flatten
# @setup
lists = [[1, 2], [3], [], [4, 5]]
# @answer
flat = list(chain.from_iterable(lists))

# @item islice-first
# @setup
gen = (x * x for x in range(100))
# @answer
list(islice(gen, 5))

# @item zip-longest-fill
# @setup
a = [1, 2, 3]
b = [10, 20]
# @answer
list(zip_longest(a, b, fillvalue=0))

# @item count-next
# @setup
seen = {0, 1, 2, 4}
# @answer
next(i for i in count() if i not in seen)

# @item cycle-islice
# @setup
colors = ["red", "green", "blue"]
# @answer
list(islice(cycle(colors), 7))

# @item pairwise-diffs
# @setup
nums = [1, 4, 9, 16]
# @answer
[b - a for a, b in pairwise(nums)]

# @tests
