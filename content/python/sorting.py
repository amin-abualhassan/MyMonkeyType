# ---
# id: py.sorting
# title: Sorting with keys and comparators
# kind: idiom
# topics: [sorting]
# structures: [list, tuple]
# difficulty: easy
# sources: [core]
# complexity: {time: "O(n log n)", space: "O(n)"}
# items:
#   - id: key
#     title: Sort by a key, in reverse and by several keys
#     tags: [gotcha]
#     notes: sorted() returns a new list while .sort() sorts in place and returns None.
#       Negate a numeric field in a tuple key to reverse only that field; the sort is
#       stable, so equal keys keep their input order.
#   - id: cmp-to-key
#     title: Custom comparator with cmp_to_key
#     topics: [sorting, string]
#     structures: [list, string]
#     difficulty: medium
#     notes: The comparator returns negative when a goes first, positive when b goes
#       first and 0 for a tie. Reach for it only when no key works, as when the order
#       depends on comparing a + b with b + a.
# ---
from functools import cmp_to_key

words = ["pear", "fig", "banana", "kiwi"]
nums = [3, 1, 2]
intervals = [[5, 7], [1, 3], [2, 4]]
people = [("cam", 88), ("ana", 92), ("bo", 88)]

# @item key
by_len = sorted(words, key=len)
desc = sorted(nums, reverse=True)
intervals.sort(key=lambda iv: iv[0])
ranked = sorted(people, key=lambda p: (-p[1], p[0]))


# @item cmp-to-key
def compare(a: str, b: str) -> int:
    if a + b > b + a:
        return -1
    if a + b < b + a:
        return 1
    return 0


def largest_concat(nums: list[int]) -> str:
    strs = [str(x) for x in nums]
    strs.sort(key=cmp_to_key(compare))
    return "".join(strs)


# @tests
def test_key():
    assert by_len == ["fig", "pear", "kiwi", "banana"]
    assert desc == [3, 2, 1]
    assert nums == [3, 1, 2]
    assert intervals == [[1, 3], [2, 4], [5, 7]]
    assert ranked == [("ana", 92), ("bo", 88), ("cam", 88)]
    assert [2, 1].sort() is None
    assert sorted([]) == []


def test_cmp_to_key():
    assert compare("9", "95") == -1
    assert compare("95", "9") == 1
    assert compare("12", "12") == 0
    assert largest_concat([10, 2]) == "210"
    assert largest_concat([3, 30, 34]) == "34330"
    assert largest_concat([7]) == "7"
    assert largest_concat([]) == ""
    assert largest_concat([0, 0]) == "00"
