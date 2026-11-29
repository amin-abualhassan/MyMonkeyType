# ---
# id: drill.comprehensions
# title: Comprehensions and functional
# kind: drill
# topics: [comprehension, functional]
# difficulty: easy
# notes: List, set, dict and generator comprehensions, then map, filter, zip, any,
#   all, sum, reduce and the operator getters.
# items:
#   - id: squares
#     title: Squares with a list comprehension
#     drill_type: write
#     difficulty: easy
#     prompt: Build the list of squares of `nums` with a list comprehension.
#     expect: "[1, 4, 9]"
#     tags: [seed]
#     notes: The expression comes first, then the `for`; `x * x` and `x**2` both work.
#   - id: evens
#     title: Even numbers with a filter clause
#     drill_type: write
#     difficulty: easy
#     prompt: List the even numbers in `range(10)` with a list comprehension and an
#       `if` filter.
#     expect: "[0, 2, 4, 6, 8]"
#     tags: [seed]
#     notes: A trailing `if` keeps only the items that pass it.
#   - id: first-letters
#     title: Set of first letters
#     drill_type: write
#     difficulty: easy
#     prompt: Set `firsts` to the set of first letters of `words`, with a set
#       comprehension.
#     check: "firsts == {'a', 'b'} and isinstance(firsts, set)"
#     tags: [seed]
#     notes: Braces around one expression make a set; empty braces make a dict, not a
#       set.
#   - id: invert-dict
#     title: Swap keys and values
#     drill_type: write
#     difficulty: easy
#     prompt: Swap the keys and values of `d` with a dict comprehension.
#     expect: "{1: 'a', 2: 'b', 3: 'c'}"
#     notes: Unpack `k, v` from `d.items()`; with duplicate values the last key wins.
#   - id: flatten
#     title: Flatten a list of lists
#     drill_type: write
#     difficulty: medium
#     prompt: Flatten `matrix` into one list with a nested list comprehension.
#     expect: "[1, 2, 3, 4, 5, 6]"
#     notes: The `for` clauses go in the same order as nested loops, outer list first,
#       then each row.
#   - id: for-clause-order
#     title: Order of the for clauses
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       [(i, j) for i in range(3) for j in range(i)]
#       ```
#     expect: "[(1, 0), (2, 0), (2, 1)]"
#     notes: The first `for` is the outer loop, so the inner `range(i)` can use `i`;
#       `i = 0` adds nothing.
#   - id: negatives-to-zero
#     title: Conditional expression in a comprehension
#     drill_type: fix
#     difficulty: medium
#     prompt: |-
#       This should replace each negative number in `nums` with 0, but it is a
#       SyntaxError. Fix it.
#       ```python
#       res = [x for x in nums if x >= 0 else 0]
#       ```
#     check: "res == [3, 0, 0, 0, 2] and nums == [3, -1, 0, -5, 2]"
#     notes: With an `else` it is a conditional expression and goes before the `for`;
#       a trailing `if` can only filter.
#   - id: generator-used-twice
#     title: A generator runs only once
#     drill_type: fix
#     difficulty: hard
#     prompt: |-
#       `biggest` should be 9, but this raises ValueError. Fix it.
#       ```python
#       squares = (x * x for x in nums)
#       total = sum(squares)
#       biggest = max(squares)
#       ```
#     check: "total == 14 and biggest == 9 and nums == [1, 2, 3]"
#     notes: The `sum` pass exhausts the generator, so `max` sees an empty one; a list
#       can be read again.
#   - id: map-int
#     title: Strings to ints with map
#     drill_type: write
#     difficulty: easy
#     prompt: Convert the strings in `strs` to a list of ints with `map`.
#     expect: "[1, 2, 3]"
#     tags: [seed]
#     notes: In Python 3 `map` returns a lazy iterator, so wrap it in `list(...)`.
#   - id: filter-empty
#     title: Drop empty strings with filter
#     drill_type: write
#     difficulty: easy
#     prompt: Drop the empty strings from `words` with `filter` and no lambda.
#     expect: "['a', 'b']"
#     tags: [seed]
#     notes: With `None` as the function `filter` keeps the truthy items; `bool` does
#       the same.
#   - id: all-zero
#     title: Are all values zero
#     drill_type: write
#     difficulty: easy
#     prompt: Check whether every value in `d` is zero, with `all` and a generator
#       expression.
#     expect: "True"
#     check: 'rerun(d={"a": 0, "b": 1}) is False and rerun(d={}) is True'
#     tags: [seed]
#     notes: It stops at the first False; `all` of an empty iterable is True.
#   - id: any-negative
#     title: Is any number negative
#     drill_type: write
#     difficulty: easy
#     prompt: Check whether any number in `nums` is negative, with `any` and a
#       generator expression.
#     expect: "True"
#     check: rerun(nums=[0, 1]) is False and rerun(nums=[]) is False
#     tags: [seed]
#     notes: It stops at the first True; `any` of an empty iterable is False.
#   - id: dot-product
#     title: Dot product with sum and zip
#     drill_type: translate
#     difficulty: medium
#     prompt: |-
#       Rewrite as one line that sets `total` with `sum`, `zip` and a generator
#       expression.
#       ```python
#       total = 0
#       for i in range(len(a)):
#           total += a[i] * b[i]
#       ```
#     check: "total == 32 and a == [1, 2, 3] and b == [4, 5, 6]"
#     notes: Zip pairs the items without indexing; a generator passed straight to
#       `sum` needs no extra brackets.
#   - id: reduce-product
#     title: Product with reduce
#     drill_type: write
#     difficulty: medium
#     prompt: Write `product(nums)` that multiplies the numbers with `reduce` (already
#       imported) and returns 1 for an empty list.
#     check: "product([2, 3, 4]) == 24 and product([]) == 1 and product([-2, 5]) == -10"
#     notes: The third argument is the starting value; without it `reduce` raises
#       TypeError on an empty list.
#   - id: max-by-itemgetter
#     title: max with itemgetter
#     drill_type: write
#     difficulty: medium
#     prompt: Find the pair in `pairs` with the highest score (its second item), using
#       `max` and `itemgetter`.
#     expect: "('bob', 7)"
#     notes: "A key of `itemgetter(1)` works like `lambda p: p[1]`; `itemgetter(1, 0)`
#       returns a tuple key."
#   - id: youngest-by-attrgetter
#     title: min with attrgetter
#     drill_type: write
#     difficulty: medium
#     prompt: Set `youngest` to the person in `people` with the smallest `age`, using
#       `min` and `attrgetter`.
#     check: "youngest.name == 'bob' and youngest.age == 25 and len(people) == 3"
#     notes: "The attribute name goes in as a string: `attrgetter('age')` reads
#       `p.age` from each item."
# ---
from functools import reduce
from operator import attrgetter, itemgetter, mul


class Person:
    def __init__(self, name, age):
        self.name = name
        self.age = age


# @item squares
# @setup
nums = [1, 2, 3]
# @answer
[x * x for x in nums]
# @alt
[x**2 for x in nums]

# @item evens
[x for x in range(10) if x % 2 == 0]

# @item first-letters
# @setup
words = ["apple", "avocado", "banana"]
# @answer
firsts = {w[0] for w in words}

# @item invert-dict
# @setup
d = {"a": 1, "b": 2, "c": 3}
# @answer
{v: k for k, v in d.items()}

# @item flatten
# @setup
matrix = [[1, 2], [3, 4], [5, 6]]
# @answer
[x for row in matrix for x in row]

# @item for-clause-order
[(1, 0), (2, 0), (2, 1)]

# @item negatives-to-zero
# @setup
nums = [3, -1, 0, -5, 2]
# @answer
res = [x if x >= 0 else 0 for x in nums]
# @alt
res = [0 if x < 0 else x for x in nums]

# @item generator-used-twice
# @setup
nums = [1, 2, 3]
# @answer
squares = [x * x for x in nums]
total = sum(squares)
biggest = max(squares)

# @item map-int
# @setup
strs = ["1", "2", "3"]
# @answer
list(map(int, strs))

# @item filter-empty
# @setup
words = ["a", "", "b"]
# @answer
list(filter(None, words))
# @alt
list(filter(bool, words))

# @item all-zero
# @setup
d = {"a": 0, "b": 0}
# @answer
all(v == 0 for v in d.values())

# @item any-negative
# @setup
nums = [1, -2, 3]
# @answer
any(x < 0 for x in nums)

# @item dot-product
# @setup
a = [1, 2, 3]
b = [4, 5, 6]
# @answer
total = sum(x * y for x, y in zip(a, b))


# @item reduce-product
def product(nums):
    return reduce(lambda a, b: a * b, nums, 1)


# @alt
def product(nums):
    return reduce(mul, nums, 1)


# @item max-by-itemgetter
# @setup
pairs = [("ann", 3), ("bob", 7), ("cy", 5)]
# @answer
max(pairs, key=itemgetter(1))

# @item youngest-by-attrgetter
# @setup
people = [Person("ann", 31), Person("bob", 25), Person("cy", 40)]
# @answer
youngest = min(people, key=attrgetter("age"))

# @tests
