# ---
# id: py.hashing
# title: Counter, defaultdict, dict.get and sets
# kind: idiom
# topics: [hashing, collections]
# structures: [hashmap]
# difficulty: easy
# sources: [core]
# items:
#   - id: counter
#     title: Counter, most_common and Counter arithmetic
#     structures: [counter]
#     patterns: [counting]
#     notes: most_common(k) sorts by count, ties in first-seen order. `-` keeps only
#       positive counts, `&` takes the smaller count and `+` adds; a missing key reads
#       as 0 without being inserted.
#   - id: defaultdict
#     title: defaultdict for grouping and counting
#     structures: [defaultdict]
#     patterns: [hashing, counting]
#     tags: [gotcha]
#     notes: Reading a missing key inserts the default, so test membership with `in`
#       instead of indexing. The factory is a callable (list, int, set), not a value.
#   - id: get-setdefault
#     title: dict.get and setdefault
#     notes: get(k, default) never inserts. setdefault(k, default) inserts only when the
#       key is missing and returns the stored value, so `.append` grows the dict's list.
#   - id: set-ops
#     title: Set operations
#     structures: [set]
#     notes: "& is intersection, | union, - difference, ^ symmetric difference and <=
#       subset. set(xs) also removes duplicates; {} is an empty dict, not a set."
# ---
from collections import Counter, defaultdict

word = "banana"
other = "bandit"
words = ["dusty", "study", "night", "thing", "dog"]
edges = [(0, 1), (1, 2), (1, 3)]
xs = [1, 2, 2, 3, 4]
ys = [3, 4, 5]

# @item counter
count = Counter(word)
top_two = count.most_common(2)
need = Counter(other) - count
common = Counter(other) & count
total = Counter(other) + count

# @item defaultdict
groups = defaultdict(list)
for w in words:
    groups["".join(sorted(w))].append(w)
degree = defaultdict(int)
for u, v in edges:
    degree[u] += 1
    degree[v] += 1

# @item get-setdefault
freq = {}
for c in word:
    freq[c] = freq.get(c, 0) + 1
by_first = {}
for w in words:
    by_first.setdefault(w[0], []).append(w)

# @item set-ops
a, b = set(xs), set(ys)
both = a & b
either = a | b
only_a = a - b
one_side = a ^ b
is_subset = both <= a


# @tests
def test_counter():
    assert top_two == [("a", 3), ("n", 2)]
    assert need == Counter({"d": 1, "i": 1, "t": 1})
    assert common == Counter({"b": 1, "a": 1, "n": 1})
    assert total["a"] == 4 and total["d"] == 1
    assert count["z"] == 0 and "z" not in count
    assert not (Counter("aab") - Counter("abab"))
    assert Counter("abc").most_common(1) == [("a", 1)]


def test_defaultdict():
    assert groups["dstuy"] == ["dusty", "study"]
    assert groups["ghint"] == ["night", "thing"]
    assert len(groups) == 3
    assert dict(degree) == {0: 1, 1: 3, 2: 1, 3: 1}
    trap = defaultdict(list)
    assert "x" not in trap
    trap["x"]
    assert "x" in trap


def test_get_setdefault():
    assert freq == {"b": 1, "a": 3, "n": 2}
    assert freq.get("z") is None and "z" not in freq
    assert by_first == {
        "d": ["dusty", "dog"],
        "s": ["study"],
        "n": ["night"],
        "t": ["thing"],
    }
    d = {"k": [1]}
    assert d.setdefault("k", []) == [1]
    d.setdefault("k", []).append(2)
    assert d == {"k": [1, 2]}


def test_set_ops():
    assert a == {1, 2, 3, 4}
    assert both == {3, 4}
    assert either == {1, 2, 3, 4, 5}
    assert only_a == {1, 2} and b - a == {5}
    assert one_side == {1, 2, 5}
    assert is_subset and not a <= b
    assert set() & a == set()
