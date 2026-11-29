# ---
# id: drill.collections
# title: collections
# kind: drill
# topics: [collections, hashing]
# structures: [counter, defaultdict, deque, ordered-dict]
# difficulty: easy
# drill_type: write
# notes: Counter, defaultdict, deque, OrderedDict and namedtuple, the standard
#   library containers interview code leans on.
# items:
#   - id: counter-missing-key
#     title: Counter and a missing key
#     prompt: Count the letters of `s` into `count` with `Counter`, then look up the
#       count of `'z'`.
#     expect: "0"
#     check: "count == {'a': 3, 'n': 2, 'b': 1} and type(count) is Counter
#       and 'z' not in count"
#     tags: [seed]
#     notes: A missing key reads as 0 and, unlike a defaultdict, is not inserted.
#   - id: most-common
#     title: Top k with most_common
#     prompt: The 2 most common letters in `count`, with their counts.
#     expect: "[('a', 3), ('n', 2)]"
#     tags: [seed]
#     notes: "`most_common(k)` sorts by count, largest first, ties in first-seen order;
#       O(n log k)."
#   - id: group-by-length
#     title: Group by length with defaultdict(list)
#     prompt: Group `words` by length into `groups`, using a `defaultdict`.
#     check: "groups == {3: ['cat', 'dog'], 5: ['mouse']} and type(groups) is defaultdict"
#     tags: [seed]
#     notes: The factory is the callable `list`, not `[]`; a missing key starts as a new
#       empty list.
#   - id: queue-popleft
#     title: Queue with deque.popleft
#     prompt: Make a queue `q` holding 1, 2, 3, then dequeue one item in O(1).
#     expect: "1"
#     check: "q == deque([2, 3])"
#     tags: [seed]
#     notes: "`popleft()` is O(1) on a deque; `list.pop(0)` shifts every item, O(n)."
#   - id: counter-arithmetic
#     title: Counter +, &, | and -
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       c1 = Counter("aab")
#       c2 = Counter("abbc")
#       ((c1 + c2)["b"], (c1 & c2)["b"], (c1 | c2)["b"], (c1 - c2)["b"])
#       ```
#     expect: "(3, 1, 2, 0)"
#     notes: "`+` adds counts, `&` keeps the min, `|` the max, and `-` drops counts that
#       fall to 0 or below."
#   - id: missing-letters
#     title: Letters still missing, with - and total
#     difficulty: medium
#     prompt: |-
#       How many letters (repeats included) are missing to build `note` from
#       `letters`? One expression with Counters.
#     expect: "3"
#     notes: "Counter subtraction keeps only the positive shortfalls; `total()` (3.10+)
#       sums them."
#   - id: can-build
#     title: Compare two Counters
#     difficulty: medium
#     prompt: |-
#       For each word in `notes`, can it be built from the letters counted in `have`?
#       A list of booleans, one Counter comparison per word.
#     expect: "[True, True, False]"
#     notes: "On Counters `<=` (3.10+) means every count fits; `==` would demand the
#       exact same letters."
#   - id: expand-elements
#     title: Expand a Counter with elements
#     prompt: Expand `count` into a sorted list with one entry per occurrence, using
#       `elements`.
#     expect: "['a', 'b', 'b']"
#     notes: "`elements()` repeats each key by its count (skipping counts below 1) and
#       returns an iterator."
#   - id: update-and-total
#     title: Counter update and total
#     prompt: Add the letters of `more` into `count` with `update`, then give the sum
#       of all its counts.
#     expect: "5"
#     check: "count == {'a': 1, 'b': 2, 'c': 2} and more == 'bcc'"
#     notes: "Counter `update` adds counts (a dict's `update` would replace them)."
#   - id: get-loop-to-defaultdict
#     title: Counting loop to defaultdict(int)
#     drill_type: translate
#     prompt: |-
#       Rewrite the counting loop with a `defaultdict(int)`, so no `.get` is needed.
#       ```python
#       count = {}
#       for ch in s:
#           count[ch] = count.get(ch, 0) + 1
#       ```
#     check: "count == {'b': 1, 'a': 3, 'n': 2} and list(count) == ['b', 'a', 'n']"
#     notes: "`int()` returns 0, so a missing key starts at 0 and `+= 1` just works."
#   - id: adjacency-sets
#     title: Adjacency sets with defaultdict(set)
#     difficulty: medium
#     prompt: |-
#       Build an undirected adjacency map `adj` from `edges` with a `defaultdict` of
#       sets.
#     check: "adj == {1: {2, 3}, 2: {1}, 3: {1}} and type(adj) is defaultdict"
#     notes: Add both directions; the sets swallow the repeated edge.
#   - id: default-infinity
#     title: defaultdict with a lambda factory
#     drill_type: fix
#     difficulty: hard
#     prompt: |-
#       This should keep the smallest distance seen per node, starting from
#       infinity, but it raises `TypeError`. Fix it.
#       ```python
#       dist = defaultdict(float("inf"))
#       dist["a"] = min(dist["a"], 3)
#       ```
#     check: "dist == {'a': 3} and dist['b'] == float('inf')"
#     notes: defaultdict needs a callable that makes the default, not the default
#       value itself; wrap it in a lambda.
#   - id: appendleft-rotate
#     title: deque appendleft and rotate
#     prompt: Add 0 at the left end of `q`, then rotate `q` one step to the right.
#     check: "q == deque([3, 0, 1, 2])"
#     notes: "`rotate(k)` moves the last k items to the front; a negative k rotates
#       left."
#   - id: window-maxlen
#     title: Bounded deque with maxlen
#     difficulty: medium
#     prompt: |-
#       Make `window`, a deque that keeps only the 3 latest values, filled from
#       `readings`, then read its oldest value by index.
#     expect: "4"
#     check: "window == deque([4, 5, 6]) and window.maxlen == 3"
#     notes: "With `maxlen`, appending to a full deque drops the item at the other end;
#       indexing the ends is O(1)."
#   - id: lru-order
#     title: OrderedDict move_to_end and popitem
#     difficulty: medium
#     prompt: |-
#       Mark `"a"` as the most recently used entry of `cache`, then evict and return
#       the least recently used one.
#     expect: "('b', 2)"
#     check: "list(cache.items()) == [('c', 3), ('a', 1)]"
#     notes: "`move_to_end(k)` makes k the newest; `popitem(last=False)` removes the
#       oldest. Both O(1), the core of an LRU cache."
#   - id: namedtuple-point
#     title: namedtuple basics
#     prompt: |-
#       Define `Point`, a namedtuple with fields `x` and `y`; make `p` at (3, 4);
#       then add its two fields, reading them by name.
#     expect: "7"
#     check: "p == (3, 4) and p.y == 4 and type(p).__name__ == 'Point'
#       and Point._fields == ('x', 'y')"
#     notes: A namedtuple is still a tuple (it unpacks, indexes and compares like one)
#       with named, read-only fields.
# ---
from collections import Counter, OrderedDict, defaultdict, deque, namedtuple

# @item counter-missing-key
# @setup
s = "banana"
# @answer
count = Counter(s)
count["z"]

# @item most-common
# @setup
count = Counter("banana")
# @answer
count.most_common(2)

# @item group-by-length
# @setup
words = ["cat", "dog", "mouse"]
# @answer
groups = defaultdict(list)
for w in words:
    groups[len(w)].append(w)

# @item queue-popleft
q = deque([1, 2, 3])
q.popleft()

# @item counter-arithmetic
(3, 1, 2, 0)

# @item missing-letters
# @setup
note = "hello"
letters = "he"
# @answer
(Counter(note) - Counter(letters)).total()
# @alt
sum((Counter(note) - Counter(letters)).values())

# @item can-build
# @setup
notes = ["aab", "aabc", "abb"]
have = Counter("aabc")
# @answer
[Counter(w) <= have for w in notes]

# @item expand-elements
# @setup
count = Counter({"b": 2, "a": 1})
# @answer
sorted(count.elements())

# @item update-and-total
# @setup
count = Counter("ab")
more = "bcc"
# @answer
count.update(more)
count.total()
# @alt
count.update(more)
sum(count.values())

# @item get-loop-to-defaultdict
# @setup
s = "banana"
# @answer
count = defaultdict(int)
for ch in s:
    count[ch] += 1

# @item adjacency-sets
# @setup
edges = [(1, 2), (2, 1), (1, 3)]
# @answer
adj = defaultdict(set)
for u, v in edges:
    adj[u].add(v)
    adj[v].add(u)

# @item default-infinity
dist = defaultdict(lambda: float("inf"))
dist["a"] = min(dist["a"], 3)

# @item appendleft-rotate
# @setup
q = deque([1, 2, 3])
# @answer
q.appendleft(0)
q.rotate(1)

# @item window-maxlen
# @setup
readings = [1, 2, 3, 4, 5, 6]
# @answer
window = deque(readings, maxlen=3)
window[0]
# @alt
window = deque(maxlen=3)
for x in readings:
    window.append(x)
window[0]

# @item lru-order
# @setup
cache = OrderedDict([("a", 1), ("b", 2), ("c", 3)])
# @answer
cache.move_to_end("a")
cache.popitem(last=False)

# @item namedtuple-point
Point = namedtuple("Point", ["x", "y"])
p = Point(3, 4)
p.x + p.y
# @alt
Point = namedtuple("Point", "x y")
p = Point(3, 4)
p.x + p.y

# @tests
