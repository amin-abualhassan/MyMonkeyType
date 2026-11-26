# ---
# id: py.bisect
# title: bisect on a sorted list
# kind: idiom
# topics: [searching, sorting]
# patterns: [binary-search]
# structures: [array]
# difficulty: easy
# sources: [core]
# items:
#   - id: left-right
#     title: bisect_left, bisect_right and counting a value
#     complexity: {time: "O(log n)", space: "O(1)"}
#     notes: bisect_left is the first index with arr[i] >= x and bisect_right the first
#       with arr[i] > x, so their difference counts x. Check i < len(arr) before
#       reading arr[i].
#   - id: insort-key
#     title: insort and bisect with key=
#     difficulty: medium
#     tags: [gotcha, python-3.10]
#     complexity: {time: "O(n) per insort", space: "O(1)"}
#     notes: With key=, bisect compares key(arr[i]) to x, so pass the key value (a time),
#       not a whole item; insort applies key to the item it inserts. insort is O(n)
#       because the list shifts.
# ---
from bisect import bisect_left, bisect_right, insort

arr = [1, 3, 5, 5, 5, 8, 10]
x = 5
vals = [2, 6, 9]
events = [(1, "wake"), (5, "work"), (9, "rest")]

# @item left-right
i = bisect_left(arr, x)
found = i < len(arr) and arr[i] == x
j = bisect_right(arr, x)
copies = j - i
in_range = bisect_right(arr, 8) - bisect_left(arr, 3)

# @item insort-key
insort(vals, 4)
pos = bisect_right(events, 6, key=lambda e: e[0])
latest = events[pos - 1]
insort(events, (7, "eat"), key=lambda e: e[0])


# @tests
def test_left_right():
    assert (i, j) == (2, 5)
    assert found
    assert copies == 3
    assert in_range == 5
    assert bisect_left(arr, 4) == bisect_right(arr, 4) == 2
    k = bisect_left(arr, 99)
    assert k == len(arr) and not (k < len(arr) and arr[k] == 99)
    assert bisect_left([], 1) == 0


def test_insort_key():
    assert vals == [2, 4, 6, 9]
    assert pos == 2
    assert latest == (5, "work")
    assert [t for t, _ in events] == [1, 5, 7, 9]
    assert events[2] == (7, "eat")
    try:
        bisect_left(events, (5, "x"), key=lambda e: e[0])
        raised = False
    except TypeError:
        raised = True
    assert raised
