# ---
# id: drill.sorting
# title: Sorting deep-dive
# kind: drill
# topics: [sorting]
# difficulty: medium
# notes: Keys, tuple keys, descending order, stability, comparators and custom
#   ordering. Python's sort is stable and O(n log n).
# items:
#   - id: by-length
#     title: Sort by length
#     drill_type: write
#     difficulty: easy
#     prompt: Sort `words` by length into a new list, without a lambda.
#     expect: "['a', 'bb', 'ccc']"
#     tags: [seed]
#     notes: Pass the function itself, `key=len`, not a call; each item's length is
#       computed once.
#   - id: by-second-item
#     title: Sort pairs by their second item
#     drill_type: write
#     difficulty: easy
#     prompt: Sort `pairs` by the letter (the second item) into a new list.
#     expect: "[(2, 'a'), (1, 'b'), (3, 'c')]"
#     tags: [seed]
#     notes: The key maps each item to what gets compared; `itemgetter(1)` does the
#       same as the lambda.
#   - id: case-insensitive
#     title: Sort ignoring case
#     drill_type: write
#     difficulty: easy
#     prompt: Sort `words` alphabetically ignoring case, into a new list, without a
#       lambda.
#     expect: "['apple', 'banana', 'Cherry']"
#     notes: A method like `str.lower` works as a key; a plain sort puts every capital
#       before every lowercase letter.
#   - id: reverse-alphabetical
#     title: Strings in descending order
#     drill_type: write
#     difficulty: easy
#     prompt: Sort `words` in reverse alphabetical order into a new list.
#     expect: "['pear', 'fig', 'apple']"
#     notes: Strings can't be negated, so descending text uses `reverse=True`, which
#       keeps the sort stable.
#   - id: negate-for-descending
#     title: Descending numbers by negating the key
#     drill_type: write
#     difficulty: easy
#     prompt: Sort `scores` by score, highest first, by negating the score in the key
#       (no `reverse`).
#     expect: "[('bob', 95), ('ann', 80), ('cy', 80)]"
#     notes: Negating flips the order of a number and, unlike `reverse=True`, can apply
#       to just one field of a tuple key.
#   - id: stable-ties
#     title: Ties keep their input order
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       sorted(["dd", "b", "aa", "c"], key=len)
#       ```
#     expect: "['b', 'c', 'dd', 'aa']"
#     notes: The sort is stable, so items with equal keys keep their input order; they
#       are not sorted any further.
#   - id: start-asc-end-desc
#     title: Intervals by start, ties by end descending
#     drill_type: write
#     difficulty: medium
#     prompt: Sort the intervals `iv` by start ascending, breaking ties by end
#       descending, with one tuple key.
#     expect: "[[1, 4], [1, 2], [3, 5]]"
#     tags: [seed]
#     notes: Tuples compare field by field; negate the number that should go
#       descending.
#   - id: intervals-by-end
#     title: Intervals by end time, in place
#     drill_type: write
#     difficulty: easy
#     prompt: Sort `intervals` in place by end time, the order greedy interval
#       scheduling needs.
#     check: "intervals == [[2, 3], [1, 4], [3, 6], [5, 7]]"
#     notes: Picking the most non-overlapping intervals sorts by end; `.sort` works in
#       place and returns None.
#   - id: keys-by-value-desc
#     title: Dict keys by value, largest first
#     drill_type: write
#     difficulty: medium
#     prompt: List the keys of `d` sorted by value, largest first, without a lambda.
#     expect: "['a', 'c', 'b']"
#     check: "d == {'a': 3, 'b': 1, 'c': 2}"
#     tags: [seed]
#     notes: Iterating a dict gives its keys, and `d.get` maps a key to its value.
#   - id: dict-by-key
#     title: Dict rebuilt in key order
#     drill_type: write
#     difficulty: easy
#     prompt: Set `res` to a new dict with the items of `d` in key order.
#     check: "list(res.items()) == [('a', 2), ('b', 3), ('c', 1)]"
#     notes: Item tuples sort by key first, and a dict keeps insertion order, so
#       `dict(...)` keeps the sorted order.
#   - id: tie-break-fix
#     title: Descending count, ascending name
#     drill_type: fix
#     difficulty: medium
#     prompt: |-
#       This should list the words by count, highest first, with ties in
#       alphabetical order, but the ties come out reversed. Fix it.
#       ```python
#       res = sorted(count, key=lambda w: (count[w], w), reverse=True)
#       ```
#     check: "res == ['fig', 'apple', 'pear', 'kiwi']"
#     notes: "`reverse=True` flips every field of the key; negate only the number so
#       names stay ascending."
#   - id: passes-to-tuple-key
#     title: Two sorts into one tuple key
#     drill_type: translate
#     difficulty: medium
#     prompt: |-
#       Rewrite the two sorts as one in-place sort with a tuple key.
#       ```python
#       nums.sort()
#       nums.sort(key=lambda x: x % 10)
#       ```
#     check: "nums == [11, 41, 12, 3, 23]"
#     notes: A stable sort by the secondary key, then by the primary, equals one sort
#       by (primary, secondary).
#   - id: two-stable-passes
#     title: Descending text field with two stable sorts
#     drill_type: write
#     difficulty: hard
#     prompt: |-
#       Sort the (name, team) tuples in `rows` in place, teams in reverse
#       alphabetical order and names ascending within a team, using two stable
#       sorts.
#     check: "rows == [('bo', 'red'), ('cy', 'red'), ('al', 'blue'), ('di', 'blue')]"
#     notes: A string field can't be negated, so sort by the secondary key first, then
#       stably by the primary with `reverse=True`.
#   - id: custom-lt
#     title: A class that sorts itself
#     drill_type: write
#     difficulty: hard
#     prompt: |-
#       Write class `Task(priority, name)` with a `__lt__` that orders by priority,
#       then name, so `sorted(tasks)` works.
#     check: "[(t.priority, t.name) for t in sorted([Task(2, 'b'), Task(1, 'z'),
#       Task(2, 'a')])] == [(1, 'z'), (2, 'a'), (2, 'b')] and not Task(1, 'a') <
#       Task(1, 'a') and not Task(2, 'a') < Task(1, 'b')"
#     notes: sorted, min and heapq only need `<`; comparing tuples breaks the ties.
#   - id: largest-number
#     title: Largest number with cmp_to_key
#     drill_type: write
#     difficulty: hard
#     prompt: |-
#       Sort the numbers of `nums` as strings into `strs` with `cmp_to_key`, so
#       that `res`, their join, is the largest possible number.
#     check: "res == '88281770' and strs == ['8', '82', '81', '7', '70']"
#     notes: Put `a` first when `a + b` beats `b + a` as a number; a comparator
#       returns a negative, zero or positive number.
# ---
from functools import cmp_to_key
from operator import itemgetter

# @item by-length
# @setup
words = ["ccc", "a", "bb"]
# @answer
sorted(words, key=len)

# @item by-second-item
# @setup
pairs = [(1, "b"), (2, "a"), (3, "c")]
# @answer
sorted(pairs, key=lambda p: p[1])
# @alt
sorted(pairs, key=itemgetter(1))

# @item case-insensitive
# @setup
words = ["banana", "apple", "Cherry"]
# @answer
sorted(words, key=str.lower)
# @alt
sorted(words, key=str.casefold)

# @item reverse-alphabetical
# @setup
words = ["pear", "apple", "fig"]
# @answer
sorted(words, reverse=True)

# @item negate-for-descending
# @setup
scores = [("ann", 80), ("bob", 95), ("cy", 80)]
# @answer
sorted(scores, key=lambda x: -x[1])

# @item stable-ties
["b", "c", "dd", "aa"]

# @item start-asc-end-desc
# @setup
iv = [[3, 5], [1, 4], [1, 2]]
# @answer
sorted(iv, key=lambda x: (x[0], -x[1]))

# @item intervals-by-end
# @setup
intervals = [[1, 4], [2, 3], [3, 6], [5, 7]]
# @answer
intervals.sort(key=lambda x: x[1])
# @alt
intervals.sort(key=itemgetter(1))

# @item keys-by-value-desc
# @setup
d = {"a": 3, "b": 1, "c": 2}
# @answer
sorted(d, key=d.get, reverse=True)

# @item dict-by-key
# @setup
d = {"c": 1, "a": 2, "b": 3}
# @answer
res = dict(sorted(d.items()))

# @item tie-break-fix
# @setup
count = {"pear": 2, "fig": 3, "apple": 2, "kiwi": 1}
# @answer
res = sorted(count, key=lambda w: (-count[w], w))

# @item passes-to-tuple-key
# @setup
nums = [23, 11, 41, 3, 12]
# @answer
nums.sort(key=lambda x: (x % 10, x))

# @item two-stable-passes
# @setup
rows = [("cy", "red"), ("al", "blue"), ("bo", "red"), ("di", "blue")]
# @answer
rows.sort(key=lambda x: x[0])
rows.sort(key=lambda x: x[1], reverse=True)
# @alt
rows.sort()
rows.sort(key=lambda x: x[1], reverse=True)


# @item custom-lt
class Task:
    def __init__(self, priority, name):
        self.priority = priority
        self.name = name

    def __lt__(self, other):
        return (self.priority, self.name) < (other.priority, other.name)


# @item largest-number
# @setup
nums = [8, 81, 82, 7, 70]
# @answer
strs = sorted(map(str, nums), key=cmp_to_key(lambda a, b: int(b + a) - int(a + b)))
res = "".join(strs)

# @tests
