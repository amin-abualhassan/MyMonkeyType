# ---
# id: py.collections-extra
# title: OrderedDict reordering and Counter as a multiset
# kind: idiom
# topics: [collections, hashing]
# difficulty: easy
# sources: [core]
# items:
#   - id: ordered-dict
#     title: Recent items with move_to_end and popitem(last=False)
#     structures: [ordered-dict]
#     tags: [gotcha]
#     related: [ds.lru-cache]
#     complexity: {time: "O(1) per visit", space: "O(k)"}
#     notes: Assigning to an existing key keeps its old position, so call
#       move_to_end(key) to mark it newest. popitem(last=False) removes the oldest
#       entry; move_to_end(key, last=False) moves a key to the front.
#   - id: counter-multiset
#     title: Multiset checks with Counter <=, - and |
#     structures: [counter]
#     patterns: [counting]
#     tags: [python-3.10]
#     related: [py.hashing]
#     notes: On Counters, a <= b means every count in a fits in b (Python 3.10+). |
#       keeps the larger count of each key and & the smaller; - drops zero and negative
#       counts, so (need - have).total() is how many items are missing.
# ---
from collections import Counter, OrderedDict

visits = ["home", "cart", "home", "help", "faq", "cart"]
letters = "aabbnnz"
note = "nab"
word = "banana"
w1, w2 = "hello", "world"

# @item ordered-dict
recent = OrderedDict()
for t, page in enumerate(visits):
    recent[page] = t
    recent.move_to_end(page)  # @blank
    if len(recent) > 3:
        recent.popitem(last=False)  # @blank
newest_first = list(reversed(recent))

# @item counter-multiset
have = Counter(letters)
can_build = Counter(note) <= have  # @blank
short_by = (Counter(word) - have).total()
tiles = Counter(w1) | Counter(w2)  # @blank


# @tests
def test_ordered_dict():
    assert list(recent.items()) == [("help", 3), ("faq", 4), ("cart", 5)]
    assert newest_first == ["cart", "faq", "help"]
    d = OrderedDict(a=1, b=2)
    d["a"] = 3
    assert list(d) == ["a", "b"]
    d.move_to_end("a")
    assert list(d) == ["b", "a"]
    d.move_to_end("a", last=False)
    assert list(d) == ["a", "b"]
    assert d.popitem() == ("b", 2) and d.popitem(last=False) == ("a", 3)
    try:
        d.popitem(last=False)
        raised = False
    except KeyError:
        raised = True
    assert raised


def test_counter_multiset():
    assert can_build
    assert not Counter(word) <= have
    assert short_by == 1
    assert tiles == Counter({"l": 2, "o": 1, "h": 1, "e": 1, "w": 1, "r": 1, "d": 1})
    assert tiles.total() == 8
    assert Counter() <= Counter("a") and Counter("a") <= Counter("a")
    assert (Counter("ab") - Counter("abc")).total() == 0
    assert Counter("aab") & Counter("abb") == Counter("ab")
