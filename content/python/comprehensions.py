# ---
# id: py.comprehensions
# title: Comprehensions
# kind: idiom
# topics: [comprehension, iteration]
# structures: [list]
# difficulty: easy
# sources: [core]
# items:
#   - id: list
#     title: List comprehension with a filter, a conditional and nested loops
#     notes: The filter `if` goes after the loop and drops items; `a if c else b` goes
#       before `for` and keeps every item. Nested `for` clauses run outer loop first.
#   - id: dict-set
#     title: Dict and set comprehensions
#     structures: [hashmap, set]
#     notes: "`{k: v for ...}` builds a dict and `{x for ...}` a set, but `{}` alone is
#       an empty dict (write `set()`). A repeated key keeps the last value."
# ---
nums = [3, -1, 4, -2, 5, 6]
matrix = [[1, 2, 3], [4, 5, 6]]
words = ["kiwi", "apple", "fig", "avocado"]

# @item list
evens = [x for x in nums if x % 2 == 0]
clipped = [x if x > 0 else 0 for x in nums]
flat = [x for row in matrix for x in row]
pairs = [(i, j) for i in range(3) for j in range(i + 1, 3)]

# @item dict-set
lengths = {w: len(w) for w in words}
index_of = {w: i for i, w in enumerate(words)}
long_words = {w: n for w, n in lengths.items() if n > 4}
initials = {w[0] for w in words}


# @tests
def test_list():
    assert evens == [4, -2, 6]
    assert clipped == [3, 0, 4, 0, 5, 6]
    assert flat == [1, 2, 3, 4, 5, 6]
    assert pairs == [(0, 1), (0, 2), (1, 2)]
    assert [x for x in [] if x > 0] == []
    assert len(clipped) == len(nums)


def test_dict_set():
    assert lengths == {"kiwi": 4, "apple": 5, "fig": 3, "avocado": 7}
    assert index_of["fig"] == 2
    assert long_words == {"apple": 5, "avocado": 7}
    assert initials == {"k", "a", "f"}
    assert {c: i for i, c in enumerate("aba")} == {"a": 2, "b": 1}
    assert type({}) is dict and type(set()) is set
