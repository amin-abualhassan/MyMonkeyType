# ---
# id: drill.classes
# title: Classes and OOP
# kind: drill
# topics: [oop, design]
# structures: [linked-list, binary-tree, stack, queue, heap]
# difficulty: medium
# notes: The classes interviews expect you to write cold, plus the dunder methods,
#   dataclasses and attribute traps around them.
# items:
#   - id: list-node
#     title: ListNode from memory
#     drill_type: write
#     difficulty: easy
#     tags: [seed]
#     prompt: |-
#       Write the `ListNode` class from memory: `val` defaults to 0 and `next` to
#       `None`.
#     check: "ListNode().val == 0 and ListNode().next is None and
#       (n := ListNode(5, ListNode(7))).val == 5 and n.next.val == 7 and
#       n.next.next is None"
#     notes: LeetCode's exact signature; `next` shadows a builtin, which is fine
#       inside the class.
#   - id: tree-node
#     title: TreeNode from memory
#     drill_type: write
#     difficulty: easy
#     prompt: |-
#       Write LeetCode's `TreeNode` class: `val` defaults to 0, `left` and `right`
#       to `None`.
#     check: "TreeNode().val == 0 and TreeNode().left is None and TreeNode().right
#       is None and (t := TreeNode(2, TreeNode(1), TreeNode(3))).left.val == 1 and
#       t.right.val == 3 and t.val == 2"
#     notes: Same shape as ListNode with two child pointers; a leaf has both set to
#       None.
#   - id: clicker
#     title: Methods that call each other
#     drill_type: write
#     difficulty: easy
#     tags: [seed]
#     prompt: |-
#       Class `Clicker`: `count` starts at 0; `inc()` adds 1 and returns it;
#       `twice()` calls `inc()` twice and returns the last result.
#     check: "Clicker().twice() == 2 and (c := Clicker()).inc() == 1 and c.inc() ==
#       2 and c.twice() == 4 and c.count == 4 and Clicker().count == 0"
#     notes: Instance state lives on `self`; one method calls another as
#       `self.inc()`, never a bare `inc()`.
#   - id: stack-class
#     title: Stack class over a list
#     drill_type: write
#     difficulty: easy
#     tags: [seed]
#     prompt: |-
#       Class `Stack` with `push`, `pop`, `top` and `empty`, storing the items in
#       a list `self.items`.
#     check: "(s := Stack()).empty() is True and s.push(1) is None and s.push(2) is
#       None and s.top() == 2 and s.empty() is False and s.pop() == 2 and
#       s.top() == 1 and s.pop() == 1 and s.empty() is True"
#     notes: The end of the list is the top, so push and pop are O(1); `not
#       self.items` is the emptiness test.
#   - id: forgot-self
#     title: Attribute set without self
#     drill_type: fix
#     difficulty: easy
#     tags: [gotcha]
#     prompt: |-
#       `Tally` should count up from 0, but `inc()` raises `AttributeError`. Fix it.
#       ```python
#       class Tally:
#           def __init__(self):
#               count = 0
#           def inc(self):
#               self.count += 1
#               return self.count
#       ```
#     check: "(t := Tally()).inc() == 1 and t.inc() == 2 and Tally().count == 0"
#     notes: A bare `count = 0` in `__init__` is a local variable that vanishes when
#       the method returns; attributes need `self.`.
#   - id: repr
#     title: A readable __repr__
#     drill_type: write
#     difficulty: medium
#     prompt: |-
#       Write `Point` with `__init__(self, x, y)` and a `__repr__` that returns an
#       f-string like `Point(1, 2)`.
#     check: "repr(Point(1, 2)) == 'Point(1, 2)' and str([Point(0, -3)]) ==
#       '[Point(0, -3)]' and Point(4, 5).x == 4 and Point(4, 5).y == 5"
#     notes: "`print` and the REPL fall back to `__repr__`, and lists always show
#       their items' `__repr__`: worth it for debugging nodes."
#   - id: property
#     title: Computed attribute with @property
#     drill_type: write
#     difficulty: medium
#     prompt: |-
#       Write `Rect` with `__init__(self, w, h)` and an `area` property, read as
#       `r.area` without parentheses.
#     check: "Rect(3, 4).area == 12 and Rect(5, 1).area == 5 and
#       isinstance(Rect.__dict__['area'], property)"
#     notes: "`@property` turns a method into a read-only attribute that is
#       recomputed on every access, so it never goes stale."
#   - id: lt-for-heap
#     title: Order objects in a heap with __lt__
#     drill_type: write
#     difficulty: medium
#     prompt: |-
#       Write `Task` with `__init__(self, priority, name)` and a `__lt__` that
#       compares by `priority`, so `heapq` pops the lowest priority first.
#     check: "(h := [Task(3, 'c'), Task(1, 'a'), Task(2, 'b')]) and heapq.heapify(h)
#       is None and [heapq.heappop(h).name for _ in range(3)] == ['a', 'b', 'c']
#       and not Task(1, 'x') < Task(1, 'y') and Task(1, 'x') < Task(2, 'y')"
#     notes: heapq only ever uses `<`; without `__lt__`, comparing two Task objects
#       raises TypeError.
#   - id: dataclass
#     title: Plain class to dataclass
#     drill_type: translate
#     difficulty: easy
#     prompt: |-
#       Rewrite as a `@dataclass` with `int` fields (`dataclass` is imported).
#       ```python
#       class Interval:
#           def __init__(self, start, end):
#               self.start = start
#               self.end = end
#       ```
#     check: "(iv := Interval(1, 4)).start == 1 and iv.end == 4 and Interval(end=9,
#       start=0).start == 0"
#     notes: "`@dataclass` writes `__init__`, `__repr__` and `__eq__` from the
#       annotated fields, in the order they are listed."
#   - id: dataclass-order
#     title: Sortable dataclass with order=True
#     drill_type: write
#     difficulty: medium
#     prompt: |-
#       Write `Job` as a dataclass whose instances sort by `priority` (an `int`)
#       and then by `name` (a `str`), using the decorator's ordering option.
#     check: "sorted([Job(2, 'b'), Job(1, 'z'), Job(2, 'a')]) == [Job(1, 'z'),
#       Job(2, 'a'), Job(2, 'b')] and Job(1, 'a') < Job(1, 'b') and Job(3,
#       'a').name == 'a'"
#     notes: "`order=True` compares instances as tuples of their fields, in field
#       order, so they work with `sorted` and `heapq`."
#   - id: class-attr-predict
#     title: Instance attribute shadows a class attribute
#     drill_type: predict
#     difficulty: hard
#     tags: [gotcha]
#     prompt: |-
#       What does the last line evaluate to?
#       ```python
#       class Config:
#           size = 10
#       a, b = Config(), Config()
#       a.size = 99
#       Config.size = 20
#       a.size, b.size
#       ```
#     expect: "(99, 20)"
#     notes: "`a.size = 99` creates an instance attribute on `a` only; `b` has none,
#       so it still reads the class attribute."
#   - id: shared-list-fix
#     title: Mutable class attribute shared by every instance
#     drill_type: fix
#     difficulty: medium
#     tags: [gotcha]
#     prompt: |-
#       Each `Bag` should keep its own items, but adding to one adds to all. Fix it.
#       ```python
#       class Bag:
#           items = []
#           def add(self, x):
#               self.items.append(x)
#       ```
#     check: "(a := Bag()) and (b := Bag()) and a.add(1) is None and b.add(2) is
#       None and a.items == [1] and b.items == [2]"
#     notes: A list in the class body is created once and shared; per-instance
#       state belongs in `__init__`.
#   - id: min-stack
#     title: MinStack with O(1) minimum
#     drill_type: write
#     difficulty: hard
#     prompt: |-
#       Write `MinStack` with `push(val)`, `pop()`, `top()` and `get_min()`, all
#       O(1): `self.stack` holds `(val, low)` pairs, `low` being the minimum so
#       far.
#     check: "(s := MinStack()).push(5) is None and s.push(2) is None and s.push(7)
#       is None and s.get_min() == 2 and s.top() == 7 and s.pop() is None and
#       s.pop() is None and s.get_min() == 5 and s.top() == 5 and s.push(-1) is
#       None and s.get_min() == -1 and s.top() == -1"
#     notes: Each entry remembers the minimum below it, so popping restores the old
#       minimum for free.
#   - id: queue-two-stacks
#     title: Queue built from two stacks
#     drill_type: write
#     difficulty: hard
#     prompt: |-
#       Write `MyQueue` (first in, first out) from two lists used as stacks,
#       `inbox` and `outbox`, with `push`, `pop`, `peek` and `empty`. `peek`
#       refills `outbox` from `inbox` only when `outbox` is empty; `pop` reuses
#       `peek`.
#     check: "(q := MyQueue()).empty() and q.push(1) is None and q.push(2) is None
#       and q.peek() == 1 and q.pop() == 1 and q.push(3) is None and q.pop() == 2
#       and not q.empty() and q.pop() == 3 and q.empty()"
#     notes: Each item moves from inbox to outbox once, so every operation is
#       amortised O(1).
# ---
import heapq
from dataclasses import dataclass


# @item list-node
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


# @item tree-node
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


# @item clicker
class Clicker:
    def __init__(self):
        self.count = 0

    def inc(self):
        self.count += 1
        return self.count

    def twice(self):
        self.inc()
        return self.inc()


# @item stack-class
class Stack:
    def __init__(self):
        self.items = []

    def push(self, x):
        self.items.append(x)

    def pop(self):
        return self.items.pop()

    def top(self):
        return self.items[-1]

    def empty(self):
        return not self.items


# @item forgot-self
class Tally:
    def __init__(self):
        self.count = 0

    def inc(self):
        self.count += 1
        return self.count


# @item repr
class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __repr__(self):
        return f"Point({self.x}, {self.y})"


# @item property
class Rect:
    def __init__(self, w, h):
        self.w = w
        self.h = h

    @property
    def area(self):
        return self.w * self.h


# @item lt-for-heap
class Task:
    def __init__(self, priority, name):
        self.priority = priority
        self.name = name

    def __lt__(self, other):
        return self.priority < other.priority


# @item dataclass
@dataclass
class Interval:
    start: int
    end: int


# @item dataclass-order
@dataclass(order=True)
class Job:
    priority: int
    name: str


# @item class-attr-predict
(99, 20)


# @item shared-list-fix
class Bag:
    def __init__(self):
        self.items = []

    def add(self, x):
        self.items.append(x)


# @item min-stack
class MinStack:
    def __init__(self):
        self.stack = []

    def push(self, val):
        low = min(val, self.stack[-1][1]) if self.stack else val
        self.stack.append((val, low))

    def pop(self):
        self.stack.pop()

    def top(self):
        return self.stack[-1][0]

    def get_min(self):
        return self.stack[-1][1]


# @item queue-two-stacks
class MyQueue:
    def __init__(self):
        self.inbox = []
        self.outbox = []

    def push(self, x):
        self.inbox.append(x)

    def pop(self):
        self.peek()
        return self.outbox.pop()

    def peek(self):
        if not self.outbox:
            while self.inbox:
                self.outbox.append(self.inbox.pop())
        return self.outbox[-1]

    def empty(self):
        return not self.inbox and not self.outbox


# @tests
