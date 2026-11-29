# ---
# id: drill.sets-tuples
# title: Sets, tuples and hashing
# kind: drill
# topics: [hashing, comprehension]
# structures: [set, tuple]
# difficulty: easy
# drill_type: write
# notes: Sets for membership and set algebra, tuples as hashable keys. Only hashable
#   (immutable) values can go in a set or be a dict key.
# items:
#   - id: has-duplicates
#     title: Does a list have duplicates?
#     prompt: Does `nums` contain duplicates? One expression.
#     expect: "True"
#     tags: [seed]
#     notes: A set keeps one copy of each value, so it is shorter exactly when there
#       are duplicates; O(n).
#   - id: common-elements
#     title: Elements in both lists
#     prompt: The elements in both `a` and `b`, as a set, with a set operator.
#     expect: "{2, 3}"
#     tags: [seed]
#     notes: "`&` is intersection; convert the lists with `set()` first, since `&`
#       needs sets on both sides."
#   - id: only-in-first
#     title: Elements only in the first list
#     prompt: The elements of `a` that are not in `b`, as a set, with a set operator.
#     expect: "{1}"
#     tags: [seed]
#     notes: "`-` is difference and is not symmetric: `set(b) - set(a)` gives `{4}`."
#   - id: list-as-key
#     title: A list as a dict key
#     drill_type: fix
#     prompt: |-
#       Using the list `[1, 2]` as a key raises `TypeError`. Fix it.
#       ```python
#       d[[1, 2]] = "pair"
#       ```
#     check: "d == {(1, 2): 'pair'}"
#     tags: [seed]
#     notes: Lists are mutable, so they have no hash; a tuple of the same values is
#       hashable.
#   - id: add-remove-discard
#     title: add, remove and discard
#     prompt: |-
#       Add 4 to `s`, take out 1 with the method that raises if it is missing, then
#       take out each value of `drop` with the one that doesn't.
#     check: "s == {2, 4} and drop == [3, 9]"
#     notes: "`remove` raises KeyError for a missing value, `discard` does nothing; both
#       are O(1)."
#   - id: union-and-xor
#     title: Union and symmetric difference
#     difficulty: medium
#     prompt: |-
#       As a tuple, with set operators: every value in `a` or `b`, and the values in
#       exactly one of them.
#     expect: "({1, 2, 3, 4}, {1, 2, 4})"
#     notes: "`|` is union, `^` symmetric difference (in one side only); `&` and `-`
#       complete the four."
#   - id: is-subset
#     title: Subset test
#     prompt: |-
#       For each word in `words`, are all its letters in the set `have`? A list of
#       booleans, one set comparison per word.
#     expect: "[True, True, False]"
#     notes: "`<=` is subset (equal sets count); `<` is a proper subset, so `'dab'`
#       would fail it."
#   - id: grid-cells
#     title: Set of grid positions
#     difficulty: medium
#     prompt: The set of `(r, c)` positions in `grid` that hold 1, with a set
#       comprehension.
#     expect: "{(0, 0), (1, 1), (2, 0), (2, 1)}"
#     notes: Tuples are hashable, so cells go straight into a set; two `for` clauses
#       nest left to right.
#   - id: unordered-pairs
#     title: Unordered pairs with frozenset
#     difficulty: medium
#     prompt: |-
#       Collect `pairs` into a set `seen` of unordered pairs, so `("a", "b")` and
#       `("b", "a")` count once, with a set comprehension of frozensets.
#     check: "seen == {frozenset(['a', 'b']), frozenset(['a', 'c'])}
#       and pairs == [('a', 'b'), ('b', 'a'), ('a', 'c')]"
#     notes: "A `set` is unhashable and can't go inside a set; `frozenset` is its
#       immutable, hashable twin."
#   - id: count-points
#     title: Tuple keys for points
#     difficulty: medium
#     prompt: |-
#       Count how often each point of `points` occurs, in a dict `count` keyed by
#       `(x, y)` tuples, using `.get`.
#     check: "count == {(1, 2): 2, (3, 4): 1} and list(count) == [(1, 2), (3, 4)]"
#     notes: Unpack each `[x, y]` in the `for`, then key by the tuple; the lists
#       themselves can't be keys.
#   - id: count-tuple-key
#     title: Group anagrams by a letter-count tuple
#     difficulty: hard
#     prompt: |-
#       Group `strs` into `groups`, keyed by each word's 26-slot letter count turned
#       into a tuple.
#     check: "list(groups.values()) == [['eat', 'tea'], ['tan'], ['bat']]
#       and all(type(k) is tuple and len(k) == 26 and sum(k) == 3 for k in groups)"
#     notes: "`tuple(count)` makes the count list hashable; O(n * k) for n words of
#       length k, no sorting."
#   - id: seen-set
#     title: Find repeats with a seen set
#     difficulty: medium
#     prompt: |-
#       In one pass over `nums`, put every value that appears more than once into
#       `dupes`, using the `seen` set.
#     check: "dupes == {1, 3} and seen == {1, 3, 4, 5} and nums == [3, 1, 4, 1, 5, 3, 1]"
#     notes: Test membership before adding; `x in seen` is O(1) on average.
#   - id: star-unpack
#     title: Unpack the first, middle and last
#     difficulty: medium
#     prompt: |-
#       In one line, unpack `nums` into `first`, `last`, and a list `middle` of
#       everything between.
#     check: "first == 1 and middle == [2, 3] and last == 4 and nums == [1, 2, 3, 4]"
#     notes: The starred name always gets a list, empty when nothing is left over.
#   - id: one-element-tuple
#     title: The one-element tuple
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       a = (5)
#       b = (5,)
#       (type(a).__name__, type(b).__name__, len(b))
#       ```
#     expect: "('int', 'tuple', 1)"
#     notes: The comma makes the tuple, not the parentheses; `(5)` is just 5.
#   - id: loop-to-set-comprehension
#     title: Loop to set comprehension
#     drill_type: translate
#     prompt: |-
#       Rewrite the loop as one set comprehension that builds `digits`.
#       ```python
#       digits = set()
#       for ch in s:
#           if ch.isdigit():
#               digits.add(ch)
#       ```
#     check: "digits == {'1', '2'}"
#     notes: "`{}` is an empty dict; an empty set is `set()`, but a comprehension with
#       braces is a set."
#   - id: set-literal-traps
#     title: set(), {} and set literals
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       a = set("hello")
#       b = {"hello"}
#       c = {}
#       (len(a), len(b), type(c).__name__)
#       ```
#     expect: "(4, 1, 'dict')"
#     notes: "`set(s)` splits a string into its distinct characters, `{s}` holds the
#       whole string, and `{}` is an empty dict."
# ---
from collections import defaultdict

# @item has-duplicates
# @setup
nums = [1, 2, 3, 1]
# @answer
len(set(nums)) != len(nums)
# @alt
len(set(nums)) < len(nums)
# @alt
len(nums) != len(set(nums))

# @item common-elements
# @setup
a = [1, 2, 3]
b = [2, 3, 4]
# @answer
set(a) & set(b)

# @item only-in-first
# @setup
a = [1, 2, 3]
b = [2, 3, 4]
# @answer
set(a) - set(b)

# @item list-as-key
# @setup
d = {}
# @answer
d[tuple([1, 2])] = "pair"
# @alt
d[(1, 2)] = "pair"
# @alt
d[1, 2] = "pair"

# @item add-remove-discard
# @setup
s = {1, 2, 3}
drop = [3, 9]
# @answer
s.add(4)
s.remove(1)
for x in drop:
    s.discard(x)

# @item union-and-xor
# @setup
a = {1, 2, 3}
b = {3, 4}
# @answer
(a | b, a ^ b)

# @item is-subset
# @setup
words = ["dab", "ab", "cab"]
have = set("badbad")
# @answer
[set(w) <= have for w in words]

# @item grid-cells
# @setup
grid = [[1, 0], [0, 1], [1, 1]]
rows, cols = 3, 2
# @answer
{(r, c) for r in range(rows) for c in range(cols) if grid[r][c] == 1}

# @item unordered-pairs
# @setup
pairs = [("a", "b"), ("b", "a"), ("a", "c")]
# @answer
seen = {frozenset(p) for p in pairs}

# @item count-points
# @setup
points = [[1, 2], [3, 4], [1, 2]]
# @answer
count = {}
for x, y in points:
    count[(x, y)] = count.get((x, y), 0) + 1
# @alt
count = {}
for p in points:
    count[tuple(p)] = count.get(tuple(p), 0) + 1

# @item count-tuple-key
# @setup
strs = ["eat", "tea", "tan", "bat"]
groups = defaultdict(list)
# @answer
for s in strs:
    count = [0] * 26
    for ch in s:
        count[ord(ch) - ord("a")] += 1
    groups[tuple(count)].append(s)

# @item seen-set
# @setup
nums = [3, 1, 4, 1, 5, 3, 1]
seen, dupes = set(), set()
# @answer
for x in nums:
    if x in seen:
        dupes.add(x)
    seen.add(x)

# @item star-unpack
# @setup
nums = [1, 2, 3, 4]
# @answer
first, *middle, last = nums

# @item one-element-tuple
("int", "tuple", 1)

# @item loop-to-set-comprehension
# @setup
s = "a1b2c1"
# @answer
digits = {ch for ch in s if ch.isdigit()}

# @item set-literal-traps
(4, 1, "dict")

# @tests
