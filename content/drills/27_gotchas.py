# ---
# id: drill.gotchas
# title: Gotchas
# kind: drill
# topics: [mutability, copying, iteration, scope]
# difficulty: medium
# notes: Python traps that break interview code. Predict first, then fix.
# items:
#   - id: shared-rows
#     title: Grid rows that are separate lists
#     drill_type: write
#     difficulty: easy
#     prompt: Build a 3 x 4 grid of zeros whose rows are separate lists, so setting
#       `grid[0][0] = 1` changes one row only.
#     check: len(grid) == 3 and len({id(row) for row in grid}) == 3 and all(row ==
#       [0] * 4 for row in grid)
#     notes: "`[[0] * 4] * 3` repeats one row object three times: every row is the
#       same list."
#   - id: deep-copy
#     title: Independent copy of a nested list
#     drill_type: write
#     prompt: Make `b` an independent copy of the nested list `a`, so changing
#       `b[0][0]` leaves `a` alone.
#     check: b == a and b is not a and all(x is not y for x, y in zip(b, a))
#     notes: "`a[:]` and `list(a)` copy only the outer list; the rows stay shared."
#   - id: floor-negative
#     title: Floor division of a negative number
#     drill_type: predict
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       -7 // 2
#       ```
#     expect: "-4"
#     notes: "`//` floors toward negative infinity; `int(-7 / 2)` truncates to -3."
#   - id: sort-returns-none
#     title: What list.sort() returns
#     drill_type: predict
#     difficulty: easy
#     prompt: |-
#       What is `result` after this runs?
#       ```python
#       nums = [3, 1, 2]
#       result = nums.sort()
#       result
#       ```
#     expect: "None"
#     notes: "`sort()` sorts in place and returns None; `sorted(nums)` returns a new list."
#   - id: mutable-default
#     title: Mutable default argument
#     drill_type: fix
#     prompt: |-
#       Each call should start from an empty list, but the second call
#       returns `[1, 2]`. Fix it.
#       ```python
#       def append_to(x, acc=[]):
#           acc.append(x)
#           return acc
#       ```
#     check: append_to(1) == [1] and append_to(2) == [2] and append_to(3, [0]) == [0, 3]
#     notes: A default is built once, when `def` runs; use None and make the list
#       inside.
#   - id: remove-while-iterating
#     title: Removing items while looping over them
#     drill_type: fix
#     prompt: |-
#       This should drop the even numbers, but it skips some. Fix it with one line.
#       ```python
#       for x in nums:
#           if x % 2 == 0:
#               nums.remove(x)
#       ```
#     check: nums == [1, 3]
#     notes: Removing shifts the later items left, so the loop jumps over the next
#       one. Build a new list instead.
#   - id: loop-to-comprehension
#     title: Loop to list comprehension
#     drill_type: translate
#     difficulty: easy
#     prompt: |-
#       Rewrite this loop as one list comprehension that builds `res`.
#       ```python
#       res = []
#       for x in nums:
#           if x > 0:
#               res.append(x * x)
#       ```
#     check: res == [9, 1, 4]
#     notes: The `if` filter goes last; the expression comes first.
#   - id: comprehension-to-map
#     title: Comprehension to map
#     drill_type: translate
#     difficulty: easy
#     prompt: |-
#       Rewrite with `map` instead of the comprehension.
#       ```python
#       lengths = [len(w) for w in words]
#       ```
#     check: lengths == [1, 2, 3]
#     notes: "`map` returns an iterator in Python 3: wrap it in `list(...)`."
#   - id: is-vs-eq
#     title: is versus == on lists
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       a = [1, 2]
#       b = a[:]
#       (a == b, a is b, [] is [])
#       ```
#     expect: "(True, False, False)"
#     notes: == compares values and is compares identity; every slice or list display
#       builds a new object. Keep is for None.
#   - id: is-on-ints
#     title: is used to compare numbers
#     drill_type: fix
#     difficulty: medium
#     prompt: |-
#       This should say whether two lists have the same total, but it fails on big
#       totals. Fix it.
#       ```python
#       def same_total(xs: list[int], ys: list[int]) -> bool:
#           return sum(xs) is sum(ys)
#       ```
#     check: "same_total([500, 500], [1000]) and same_total([], [0]) and not
#       same_total([1], [2]) and same_total([10**6], [999999, 1])"
#     notes: Equal ints are not promised to be one object (CPython caches only -5 to
#       256), so is can be False for equal values. Use == for values.
#   - id: immutable-strings
#     title: Changing one character of a string
#     drill_type: fix
#     difficulty: easy
#     prompt: |-
#       Strings can't be changed in place, so this raises. Fix it by building a new
#       string from a slice, so `s` reads "bat".
#       ```python
#       s[0] = "b"
#       ```
#     check: "s == 'bat'"
#     notes: Every string operation returns a new string. For many edits, change a list
#       of characters and join it once.
#   - id: exhausted-zip
#     title: Reusing a zip
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       What does the last line evaluate to?
#       ```python
#       pairs = zip([1, 2], ["a", "b"])
#       first = list(pairs)
#       (first, list(pairs))
#       ```
#     expect: "([(1, 'a'), (2, 'b')], [])"
#     notes: zip, map, filter and generators are one-pass iterators, and the first list()
#       used it up. Keep a list when you need the values twice.
#   - id: exhausted-map
#     title: A map read twice
#     drill_type: fix
#     difficulty: medium
#     prompt: |-
#       `max` fails with "empty sequence" although `sum` worked. Fix it so both calls
#       see every value.
#       ```python
#       squares = map(lambda x: x * x, nums)
#       total = sum(squares)
#       biggest = max(squares)
#       ```
#     check: "squares == [1, 9, 4] and total == 14 and biggest == 9"
#     notes: sum() consumed the map, so max() got nothing. A list can be read any number
#       of times.
#   - id: late-binding-lambdas
#     title: Lambdas made in a loop
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       fs = [lambda: i for i in range(3)]
#       [f() for f in fs]
#       ```
#     expect: "[2, 2, 2]"
#     notes: A lambda looks i up when it is called, not when it is made, and by then the
#       loop ended at 2. Bind it early with a default argument (i=i).
#   - id: tuple-plus-equals
#     title: += on a list inside a tuple
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What is `t` after this runs?
#       ```python
#       t = ([1], 2)
#       try:
#           t[0] += [3]
#       except TypeError:
#           pass
#       t
#       ```
#     expect: "([1, 3], 2)"
#     notes: += extends the list in place first, then tries to store it back into the
#       tuple, which raises; the list has already changed.
#   - id: list-times-dicts
#     title: Multiplying a list of dicts
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       What is `counts` after this runs?
#       ```python
#       counts = [{}] * 2
#       counts[0]["a"] = 1
#       counts
#       ```
#     expect: "[{'a': 1}, {'a': 1}]"
#     notes: list * n copies references, so both slots hold the same dict. Build
#       separate ones with a comprehension, one new dict per slot.
# ---
import copy

# @item shared-rows
grid = [[0] * 4 for _ in range(3)]

# @item deep-copy
# @setup
a = [[1, 2], [3, 4]]
# @answer
b = copy.deepcopy(a)
# @alt
b = [row[:] for row in a]

# @item floor-negative
-4

# @item sort-returns-none
None


# @item mutable-default
def append_to(x, acc=None):
    if acc is None:
        acc = []
    acc.append(x)
    return acc


# @item remove-while-iterating
# @setup
nums = [2, 4, 1, 6, 3]
# @answer
nums = [x for x in nums if x % 2 != 0]
# @alt
nums[:] = [x for x in nums if x % 2 != 0]

# @item loop-to-comprehension
# @setup
nums = [3, -1, 0, 1, 2]
# @answer
res = [x * x for x in nums if x > 0]

# @item comprehension-to-map
# @setup
words = ["a", "bb", "ccc"]
# @answer
lengths = list(map(len, words))
# @alt
lengths = list(map(lambda w: len(w), words))

# @item is-vs-eq
(True, False, False)


# @item is-on-ints
def same_total(xs: list[int], ys: list[int]) -> bool:
    return sum(xs) == sum(ys)


# @item immutable-strings
# @setup
s = "cat"
# @answer
s = "b" + s[1:]

# @item exhausted-zip
([(1, "a"), (2, "b")], [])

# @item exhausted-map
# @setup
nums = [1, 3, 2]
# @answer
squares = [x * x for x in nums]
total = sum(squares)
biggest = max(squares)
# @alt
squares = list(map(lambda x: x * x, nums))
total = sum(squares)
biggest = max(squares)

# @item late-binding-lambdas
[2, 2, 2]

# @item tuple-plus-equals
([1, 3], 2)

# @item list-times-dicts
[{"a": 1}, {"a": 1}]

# @tests
