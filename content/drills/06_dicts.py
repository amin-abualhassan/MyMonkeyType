# ---
# id: drill.dicts
# title: Dicts
# kind: drill
# topics: [hashing, comprehension]
# structures: [hashmap]
# difficulty: easy
# drill_type: write
# notes: Plain dicts for counting, grouping, lookups and ordering. Recall the shape
#   first, then type it.
# items:
#   - id: count-with-get
#     title: Count words with .get
#     prompt: Count the words in `words` into a plain dict `count`, using `.get`.
#     check: "count == {'a': 3, 'b': 1, 'c': 1} and list(count) == ['a', 'b', 'c']
#       and type(count) is dict and words == ['a', 'b', 'a', 'c', 'a']"
#     tags: [seed]
#     notes: "`get(k, 0)` reads a missing key as 0 without inserting it; O(n)."
#   - id: max-key
#     title: Key with the largest value
#     prompt: The key of `count` with the largest count, in one expression.
#     expect: "'a'"
#     tags: [seed]
#     notes: "`max(count)` compares the keys themselves; `key=count.get` ranks them by
#       value."
#   - id: group-with-setdefault
#     title: Group words with setdefault
#     difficulty: medium
#     prompt: Group `words` into a dict `groups` keyed by each word's sorted letters (as
#       a string), using `setdefault`.
#     check: "groups == {'aet': ['eat', 'tea'], 'ant': ['tan']}"
#     tags: [seed]
#     notes: "`setdefault` inserts the empty list only when the key is missing and
#       returns the stored list, so `.append` grows the dict's list."
#   - id: value-to-index
#     title: Map each value to its index
#     prompt: Map each value of `nums` to its index, in one line.
#     expect: "{10: 0, 20: 1, 30: 2}"
#     tags: [seed]
#     notes: "`enumerate` yields (index, value): swap them in the comprehension."
#   - id: print-pairs
#     title: Print every key and value
#     prompt: |-
#       Print every pair of `count` as `key: value`, one per line, looping over its
#       items.
#     expect_stdout: "a: 3\nb: 1\nc: 1\n"
#     tags: [seed]
#     notes: "`.items()` gives (key, value) pairs in insertion order; unpack them in the
#       `for`."
#   - id: pop-safely
#     title: Remove a key that may be missing
#     prompt: |-
#       Remove the key `'b'` from every dict in `counts` with `pop`, so it also works
#       when `'b'` is missing (the second dict has none).
#     check: "counts == [{'a': 3, 'c': 1}, {'a': 3, 'c': 1}]"
#     tags: [seed]
#     notes: "`pop(k, None)` returns the default for a missing key; `del d[k]` and
#       `pop(k)` raise KeyError."
#   - id: in-checks-keys
#     title: What `in` looks at
#     drill_type: predict
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       d = {"a": 3, "b": 1}
#       (3 in d, "a" in d, 3 in d.values())
#       ```
#     expect: "(False, True, True)"
#     notes: "`in` on a dict tests keys in O(1); `in d.values()` scans the values in
#       O(n)."
#   - id: invert
#     title: Invert a dict
#     difficulty: medium
#     prompt: Invert `d` so its values become the keys, with a dict comprehension.
#     expect: "{1: 'a', 2: 'b', 3: 'c'}"
#     notes: Only safe when the values are unique and hashable; a repeated value keeps
#       the last key.
#   - id: keys-by-value
#     title: Keys sorted by value
#     difficulty: medium
#     prompt: The keys of `count` sorted by their values, smallest first.
#     expect: "['c', 'b', 'a']"
#     check: "count == {'b': 2, 'a': 3, 'c': 1}"
#     notes: "Sorting a dict sorts its keys; `key=count.get` ranks each key by its value.
#       O(n log n)."
#   - id: sort-ties-by-key
#     title: Sort by value, ties by key
#     drill_type: fix
#     difficulty: hard
#     prompt: |-
#       This should list the `(key, count)` pairs by count, largest first, with ties
#       in alphabetical order, but `'b'` comes before `'a'`. Fix it.
#       ```python
#       pairs = sorted(count.items(), key=lambda kv: kv[1], reverse=True)
#       ```
#     check: "pairs == [('c', 5), ('a', 2), ('b', 2), ('d', 1)]"
#     notes: "`reverse=True` flips every part of the key, ties too; negate the number
#       instead and keep the key ascending."
#   - id: merge-with-pipe
#     title: Merge two dicts with |
#     prompt: |-
#       Merge `a` and `b` into a new dict `merged` with the dict merge operator,
#       `b`'s values winning on shared keys, leaving both unchanged.
#     check: "merged == {'x': 1, 'y': 20, 'z': 30} and a == {'x': 1, 'y': 2}
#       and b == {'y': 20, 'z': 30}"
#     notes: "`a | b` (Python 3.9+) builds a new dict; the right side wins on clashes."
#   - id: loop-to-update
#     title: Copy pairs in with update
#     drill_type: translate
#     prompt: |-
#       Rewrite the loop as one method call that changes `d` in place.
#       ```python
#       for k, v in extra.items():
#           d[k] = v
#       ```
#     check: "d == {'a': 1, 'b': 5, 'c': 3} and extra == {'b': 5, 'c': 3}"
#     notes: "`update` overwrites shared keys in place and returns None; `d |= extra`
#       does the same."
#   - id: nested-setdefault
#     title: Dict of dicts for a weighted graph
#     difficulty: hard
#     prompt: |-
#       Build `graph`, a dict of dicts with `graph[u][v] == w` for every edge in
#       `edges`, using `setdefault` to create the inner dicts.
#     check: "graph == {'a': {'b': 3, 'c': 1}, 'b': {'c': 2}}"
#     notes: "`setdefault(u, {})` returns the inner dict (new or existing), so you can
#       assign into it on the same line."
#   - id: freq-of-freq
#     title: Frequency of frequencies
#     difficulty: medium
#     prompt: |-
#       Build `freq`, mapping each count in `count` to how many keys have it, by
#       looping over `.values()` with `.get`.
#     check: "list(freq.items()) == [(1, 2), (3, 1), (2, 1)]
#       and count == {'a': 1, 'b': 3, 'c': 1, 'd': 2}"
#     notes: Count the counts; loop over the values, since the keys don't matter here.
#   - id: dedupe-keep-order
#     title: Remove duplicates, keep the order
#     difficulty: medium
#     prompt: |-
#       Remove the duplicates from `nums`, keeping first-seen order, in one expression
#       with `dict.fromkeys`, without changing `nums`.
#     expect: "[3, 1, 2]"
#     check: "nums == [3, 1, 3, 2, 1]"
#     notes: "Dicts keep insertion order, so the keys of `dict.fromkeys` are the first
#       occurrences; `list(set(nums))` loses the order."
#   - id: delete-while-iterating
#     title: Deleting keys while looping
#     drill_type: fix
#     difficulty: hard
#     prompt: |-
#       This should drop the keys whose count is 0, but it raises `RuntimeError`.
#       Fix it.
#       ```python
#       for k in count:
#           if count[k] == 0:
#               del count[k]
#       ```
#     check: "count == {'b': 2}"
#     notes: A dict can't change size while you loop over it; loop over a copy of the
#       keys, or build a new dict.
# ---

# @item count-with-get
# @setup
words = ["a", "b", "a", "c", "a"]
# @answer
count = {}
for w in words:
    count[w] = count.get(w, 0) + 1

# @item max-key
# @setup
count = {"a": 3, "b": 1, "c": 1}
# @answer
max(count, key=count.get)
# @alt
max(count, key=lambda k: count[k])

# @item group-with-setdefault
# @setup
words = ["eat", "tea", "tan"]
# @answer
groups = {}
for w in words:
    groups.setdefault("".join(sorted(w)), []).append(w)

# @item value-to-index
# @setup
nums = [10, 20, 30]
# @answer
{v: i for i, v in enumerate(nums)}
# @alt
{nums[i]: i for i in range(len(nums))}

# @item print-pairs
# @setup
count = {"a": 3, "b": 1, "c": 1}
# @answer
for k, v in count.items():
    print(f"{k}: {v}")
# @alt
for k, v in count.items():
    print(k, v, sep=": ")

# @item pop-safely
# @setup
counts = [{"a": 3, "b": 1, "c": 1}, {"a": 3, "c": 1}]
# @answer
for d in counts:
    d.pop("b", None)

# @item in-checks-keys
(False, True, True)

# @item invert
# @setup
d = {"a": 1, "b": 2, "c": 3}
# @answer
{v: k for k, v in d.items()}
# @alt
{d[k]: k for k in d}

# @item keys-by-value
# @setup
count = {"b": 2, "a": 3, "c": 1}
# @answer
sorted(count, key=count.get)
# @alt
sorted(count, key=lambda k: count[k])

# @item sort-ties-by-key
# @setup
count = {"b": 2, "a": 2, "c": 5, "d": 1}
# @answer
pairs = sorted(count.items(), key=lambda kv: (-kv[1], kv[0]))

# @item merge-with-pipe
# @setup
a = {"x": 1, "y": 2}
b = {"y": 20, "z": 30}
# @answer
merged = a | b

# @item loop-to-update
# @setup
d = {"a": 1, "b": 2}
extra = {"b": 5, "c": 3}
# @answer
d.update(extra)

# @item nested-setdefault
# @setup
edges = [("a", "b", 3), ("a", "c", 1), ("b", "c", 2)]
# @answer
graph = {}
for u, v, w in edges:
    graph.setdefault(u, {})[v] = w

# @item freq-of-freq
# @setup
count = {"a": 1, "b": 3, "c": 1, "d": 2}
# @answer
freq = {}
for n in count.values():
    freq[n] = freq.get(n, 0) + 1

# @item dedupe-keep-order
# @setup
nums = [3, 1, 3, 2, 1]
# @answer
list(dict.fromkeys(nums))

# @item delete-while-iterating
# @setup
count = {"a": 0, "b": 2, "c": 0}
# @answer
for k in list(count):
    if count[k] == 0:
        del count[k]
# @alt
count = {k: v for k, v in count.items() if v != 0}

# @tests
