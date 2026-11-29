# ---
# id: drill.lists-core
# title: "Lists: core"
# kind: drill
# topics: [array, slicing, mutability, copying]
# structures: [list, deque]
# difficulty: easy
# notes: Everyday list operations, which ones change the list in place, and copies
#   versus aliases.
# items:
#   - id: last-element
#     title: Last element
#     drill_type: write
#     difficulty: easy
#     prompt: Get the last element of `nums`.
#     expect: "5"
#     check: "nums == [3, 1, 4, 1, 5]"
#     tags: [seed]
#     notes: A negative index counts from the end; reading it is O(1) and removes
#       nothing.
#   - id: sorted-desc-copy
#     title: Sorted copy, descending
#     drill_type: write
#     difficulty: easy
#     prompt: Get a copy of `nums` sorted in descending order, without changing `nums`.
#     expect: "[5, 4, 3, 1, 1]"
#     check: "nums == [3, 1, 4, 1, 5]"
#     tags: [seed]
#     notes: "`sorted` returns a new list and leaves `nums` alone; `nums.sort()` would
#       change it. O(n log n)."
#   - id: append-then-pop
#     title: Append, then pop it back
#     drill_type: write
#     difficulty: easy
#     prompt: Add `9` to the end of `nums`, then remove and return it.
#     expect: "9"
#     check: "nums == [3, 1, 4, 1, 5]"
#     tags: [seed]
#     notes: append and pop() both work at the back of the list in O(1); pop() returns
#       the item it removes.
#   - id: reversed-copy
#     title: Reversed copy
#     drill_type: write
#     difficulty: easy
#     prompt: Get a reversed copy of `nums`.
#     expect: "[5, 1, 4, 1, 3]"
#     check: "nums == [3, 1, 4, 1, 5]"
#     tags: [seed]
#     notes: "`nums[::-1]` and `list(reversed(nums))` both copy; `nums.reverse()`
#       reverses in place and returns None."
#   - id: insert-front
#     title: Insert at the front
#     drill_type: write
#     difficulty: easy
#     prompt: Insert `0` at the front of `nums` with a list method.
#     check: "nums == [0, 3, 1, 4, 1, 5]"
#     tags: [seed]
#     notes: "`insert(i, x)` shifts every later item, so it is O(n); for many front
#       inserts use a deque and `appendleft`."
#   - id: five-zeros
#     title: A list of five zeros
#     drill_type: write
#     difficulty: easy
#     prompt: Make a list of five zeros.
#     expect: "[0, 0, 0, 0, 0]"
#     tags: [seed]
#     notes: "`[0] * n` is fine for immutable items; rows of a grid need a comprehension
#       instead."
#   - id: swap-first-last
#     title: Swap first and last in one line
#     drill_type: write
#     difficulty: medium
#     prompt: Swap the first and last elements of `nums` in one line.
#     check: "nums == [5, 1, 4, 1, 3]"
#     tags: [seed]
#     notes: The right side is built as a tuple first and then unpacked into the
#       targets, so no temporary variable is needed.
#   - id: pop-front-deque
#     title: pop(0) to deque.popleft()
#     drill_type: translate
#     difficulty: medium
#     prompt: |-
#       Rewrite this with a `deque` named `q`, so taking the front is O(1).
#       ```python
#       q = [4, 8, 15]
#       q.append(16)
#       front = q.pop(0)
#       ```
#     check: "front == 4 and list(q) == [8, 15, 16]"
#     notes: "`list.pop(0)` shifts every remaining item left (O(n)); `deque.popleft()`
#       is O(1)."
#   - id: remove-del-pop
#     title: remove vs del vs pop(i)
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       a = [5, 3, 5, 1, 3]
#       a.remove(3)
#       del a[0]
#       x = a.pop(1)
#       a, x
#       ```
#     expect: "([5, 3], 1)"
#     notes: "`remove(x)` deletes the first item equal to x, `del a[i]` deletes by
#       index, and `pop(i)` deletes by index and returns the item."
#   - id: index-and-count
#     title: index and count
#     drill_type: write
#     difficulty: easy
#     prompt: As a tuple, get the index of the first `4` in `nums` and how many times
#       `1` occurs in it.
#     expect: "(1, 3)"
#     notes: "`index` returns the first match and raises ValueError when there is none;
#       `count` scans the whole list. Both are O(n)."
#   - id: extend-in-place
#     title: Extend in place
#     drill_type: write
#     difficulty: medium
#     prompt: Add the items of `more` to the end of `nums` in place, so `alias` sees
#       them too.
#     check: "alias == [1, 2, 3, 4] and nums is alias and more == [3, 4]"
#     notes: "`nums = nums + more` builds a new list and rebinds the name, so `alias`
#       keeps the old one; `extend` and `+=` change the list itself."
#   - id: slice-assign
#     title: Replace a slice in place
#     drill_type: write
#     difficulty: medium
#     prompt: Replace `nums[1]`, `nums[2]` and `nums[3]` with the two items `[0, 0]`
#       using one slice assignment.
#     check: "nums == [9, 0, 0, 5]"
#     notes: A slice assignment may change the length, since the slice and the new list
#       can differ in size.
#   - id: deepcopy-fix
#     title: Copy a nested list deeply
#     drill_type: fix
#     difficulty: medium
#     prompt: |-
#       Changing `b` should leave the nested list `a` alone, but `a[0][0]` becomes 99
#       too. Fix the copy.
#       ```python
#       b = list(a)
#       b[0][0] = 99
#       ```
#     check: "a == [[1, 2], [3, 4]] and b == [[99, 2], [3, 4]]"
#     notes: "`list(a)` and `a[:]` copy only the outer list, so the inner lists stay
#       shared; `copy.deepcopy` copies every level."
#   - id: sort-reverse-none
#     title: What sort() and reverse() return
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       a = [3, 1, 2]
#       b = a.sort()
#       c = a.reverse()
#       a, b, c
#       ```
#     expect: "([3, 2, 1], None, None)"
#     notes: "`sort()` and `reverse()` change the list in place and return None;
#       `sorted()` and `reversed()` give new objects."
#   - id: longest-max-key
#     title: max with a key and a default
#     drill_type: write
#     difficulty: medium
#     prompt: |-
#       Write `longest(words)` with a one-line body using `max`: the longest word
#       (the first one on a tie), or `""` when `words` is empty.
#     check: "longest(['kiwi', 'banana', 'fig', 'cherry']) == 'banana' and
#       longest(['ab', 'cd']) == 'ab' and longest([]) == ''"
#     notes: "`max` keeps the first of equal keys, and `default` is returned for an
#       empty input instead of raising ValueError."
#   - id: star-unpack
#     title: First and the rest
#     drill_type: write
#     difficulty: easy
#     prompt: With one starred assignment, put the first item of `nums` in `first` and
#       the others, as a list, in `rest`.
#     check: "first == 8 and rest == [6, 7, 5] and nums == [8, 6, 7, 5]"
#     notes: The starred name always gets a list, an empty one when nothing is left
#       over.
# ---
import copy
from collections import deque

# @item last-element
# @setup
nums = [3, 1, 4, 1, 5]
# @answer
nums[-1]

# @item sorted-desc-copy
# @setup
nums = [3, 1, 4, 1, 5]
# @answer
sorted(nums, reverse=True)
# @alt
sorted(nums)[::-1]

# @item append-then-pop
# @setup
nums = [3, 1, 4, 1, 5]
# @answer
nums.append(9)
nums.pop()

# @item reversed-copy
# @setup
nums = [3, 1, 4, 1, 5]
# @answer
nums[::-1]
# @alt
list(reversed(nums))

# @item insert-front
# @setup
nums = [3, 1, 4, 1, 5]
# @answer
nums.insert(0, 0)

# @item five-zeros
[0] * 5
# @alt
[0 for _ in range(5)]

# @item swap-first-last
# @setup
nums = [3, 1, 4, 1, 5]
# @answer
nums[0], nums[-1] = nums[-1], nums[0]
# @alt
nums[-1], nums[0] = nums[0], nums[-1]

# @item pop-front-deque
q = deque([4, 8, 15])
q.append(16)
front = q.popleft()

# @item remove-del-pop
([5, 3], 1)

# @item index-and-count
# @setup
nums = [2, 4, 1, 4, 1, 1]
# @answer
nums.index(4), nums.count(1)
# @alt
(nums.index(4), nums.count(1))

# @item extend-in-place
# @setup
nums = [1, 2]
alias = nums
more = [3, 4]
# @answer
nums.extend(more)
# @alt
nums += more

# @item slice-assign
# @setup
nums = [9, 8, 7, 6, 5]
# @answer
nums[1:4] = [0, 0]

# @item deepcopy-fix
# @setup
a = [[1, 2], [3, 4]]
# @answer
b = copy.deepcopy(a)
b[0][0] = 99
# @alt
b = [row[:] for row in a]
b[0][0] = 99

# @item sort-reverse-none
([3, 2, 1], None, None)


# @item longest-max-key
def longest(words):
    return max(words, key=len, default="")


# @item star-unpack
# @setup
nums = [8, 6, 7, 5]
# @answer
first, *rest = nums

# @tests
