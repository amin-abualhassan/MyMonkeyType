# ---
# id: drill.linked-lists
# title: Linked lists
# kind: drill
# topics: [linked-list]
# patterns: [fast-slow-pointers, in-place]
# structures: [linked-list]
# difficulty: medium
# notes: Build, walk, relink and guard ListNode chains with the house names dummy,
#   cur, prev and nxt.
# items:
#   - id: build-one-line
#     title: Build a short list in one line
#     drill_type: write
#     difficulty: easy
#     tags: [seed]
#     prompt: Build the list `1 → 2 → 3` in one line, naming its first node `head`.
#     check: "_vals(head) == [1, 2, 3]"
#     notes: Nest the constructors from the inside out; the innermost node's `next`
#       defaults to None.
#   - id: print-walk
#     title: Walk the list and print each value
#     drill_type: write
#     difficulty: easy
#     tags: [seed]
#     prompt: Walk the list from `head` with `cur` and print each value, one per
#       line.
#     expect_stdout: "1\n2\n3\n"
#     notes: "`while cur` stops after the last node, whose `next` is None; walking
#       with `cur` keeps `head` pointing at the start."
#   - id: count-nodes
#     title: Count the nodes
#     drill_type: write
#     difficulty: easy
#     tags: [seed]
#     prompt: Count the nodes of the list at `head` into `count`, walking with `cur`.
#     check: "count == 3 and _vals(head) == [1, 2, 3]"
#     notes: The same walk as printing, with a counter; O(n) time, O(1) space.
#   - id: build-dummy
#     title: Build a list from values with a dummy node
#     drill_type: write
#     difficulty: easy
#     tags: [seed]
#     prompt: |-
#       Build `4 → 5 → 6` from `vals` with a `dummy` node and a pointer to the last
#       node (`cur`, or `tail`), then set `head` to the real first node.
#     check: "_vals(head) == [4, 5, 6]"
#     notes: The dummy removes the empty-list special case; the real head is
#       `dummy.next`.
#   - id: to-list
#     title: Linked list to Python list
#     drill_type: write
#     difficulty: easy
#     prompt: |-
#       Write `to_list(head)` that returns the list's values as a Python list
#       (`[]` for an empty list).
#     check: "to_list(_make([7, 8, 9])) == [7, 8, 9] and to_list(None) == [] and
#       to_list(ListNode(4)) == [4]"
#     notes: "`while cur` already handles `head is None`: the loop never runs and
#       `res` stays empty."
#   - id: build-backwards
#     title: Build a list by prepending
#     drill_type: translate
#     difficulty: medium
#     prompt: |-
#       Rewrite without a dummy node: start from `head = None` and prepend the
#       values from last to first.
#       ```python
#       dummy = ListNode()
#       cur = dummy
#       for v in vals:
#           cur.next = ListNode(v)
#           cur = cur.next
#       head = dummy.next
#       ```
#     check: "_vals(head) == [7, 8, 9]"
#     notes: "`ListNode(v, head)` puts the new node in front, so walking the values
#       backwards leaves them in order."
#   - id: insert-after
#     title: Insert a node after a given node
#     drill_type: write
#     difficulty: easy
#     prompt: Insert a new node holding `x` right after `node`, in one line.
#     check: "_vals(head) == [1, 3, 7, 4] and node.next.val == 7"
#     notes: The new node takes over `node.next` before `node` points to it; the
#       right side is evaluated first.
#   - id: guard-second
#     title: Guard against short lists
#     drill_type: write
#     difficulty: easy
#     prompt: |-
#       Write `second(head)` that returns the second node's value, or `-1` when
#       the list has fewer than two nodes, in one `return`.
#     check: "second(None) == -1 and second(ListNode(5)) == -1 and
#       second(_make([5, 6, 7])) == 6"
#     notes: "`and` short-circuits, so `head.next` is only read once `head` is known
#       to exist."
#   - id: none-guard-fix
#     title: Crash on an empty list
#     drill_type: fix
#     difficulty: medium
#     tags: [gotcha]
#     prompt: |-
#       `last_val` should return the last value, or `None` for an empty list, but
#       it crashes on `None`. Fix it with an early return.
#       ```python
#       def last_val(head):
#           cur = head
#           while cur.next:
#               cur = cur.next
#           return cur.val
#       ```
#     check: "last_val(None) is None and last_val(_make([4, 5, 6])) == 6 and
#       last_val(ListNode(9)) == 9"
#     notes: "`while cur.next` reads `.next` before testing `cur`; guard the empty
#       list first."
#   - id: remove-all
#     title: Remove every node with a value
#     drill_type: write
#     difficulty: medium
#     prompt: |-
#       Write `remove_all(head, val)` that unlinks every node holding `val`, using
#       a `dummy` node in front of `head` and `cur`, and returns the new head.
#     check: "_vals(remove_all(_make([6, 1, 6, 2, 6]), 6)) == [1, 2] and
#       remove_all(_make([3, 3]), 3) is None and _vals(remove_all(_make([1, 2]),
#       5)) == [1, 2] and remove_all(None, 1) is None"
#     notes: Only step `cur` when you keep `cur.next`; after unlinking, the new
#       `cur.next` must be checked too.
#   - id: reverse
#     title: Reverse a list iteratively
#     drill_type: write
#     difficulty: medium
#     prompt: |-
#       Write `reverse(head)` that reverses the list in place with `prev`, `cur`
#       and `nxt`, iteratively, and returns the new head.
#     check: "_vals(reverse(_make([1, 2, 3, 4]))) == [4, 3, 2, 1] and reverse(None)
#       is None and _vals(reverse(_make([5]))) == [5]"
#     notes: Save `nxt` before turning `cur.next` back to `prev`; `prev` ends on the
#       new head. O(n) time, O(1) space.
#   - id: lost-next
#     title: Reversing without saving next
#     drill_type: predict
#     difficulty: hard
#     tags: [gotcha]
#     prompt: |-
#       What does the last line evaluate to?
#       ```python
#       head = ListNode(1, ListNode(2, ListNode(3)))
#       prev, cur = None, head
#       while cur:
#           cur.next = prev
#           prev = cur
#           cur = cur.next
#       prev.val, prev.next
#       ```
#     expect: "(1, None)"
#     notes: "`cur.next` was overwritten with `prev` (None) before stepping, so the
#       loop ends after one node and the rest of the list is lost."
#   - id: middle
#     title: Middle node with slow and fast pointers
#     drill_type: write
#     difficulty: medium
#     prompt: |-
#       Write `middle(head)` that returns the middle node using `slow` and `fast`
#       pointers (the second middle when the length is even).
#     check: "middle(_make([1, 2, 3, 4, 5])).val == 3 and middle(_make([1, 2, 3,
#       4])).val == 3 and middle(_make([9])).val == 9 and middle(_make([1,
#       2])).val == 2"
#     notes: "`fast` moves two steps per `slow` step, so `slow` is halfway when
#       `fast` runs out; test `fast` before `fast.next`."
#   - id: has-cycle
#     title: Detect a cycle (Floyd)
#     drill_type: write
#     difficulty: hard
#     prompt: |-
#       Write `has_cycle(head)` that returns whether the list loops back on
#       itself, with `slow` and `fast` pointers and O(1) extra space.
#     check: "has_cycle(None) is False and has_cycle(_make([1, 2])) is False and
#       has_cycle(_make([1, 2, 3])) is False and has_cycle(_cyclic([1, 2, 3, 4], 1))
#       is True and has_cycle(_cyclic([1], 0)) is True"
#     notes: Inside a loop the fast pointer gains one node per step, so it must land
#       on the slow one; compare nodes with `is`.
#   - id: merge-sorted
#     title: Merge two sorted lists
#     drill_type: write
#     difficulty: hard
#     prompt: |-
#       Write `merge(a, b)` that merges two sorted lists into one by relinking
#       their nodes (ties take from `a` first), with a `dummy` node and `cur`, and
#       returns the merged head.
#     check: "_vals(merge(_make([1, 3, 5]), _make([2, 3, 6]))) == [1, 2, 3, 3, 5, 6]
#       and _vals(merge(None, _make([4]))) == [4] and merge(None, None) is None and
#       _vals(merge(_make([1, 2]), _make([7, 8, 9]))) == [1, 2, 7, 8, 9] and
#       (x := ListNode(3)) and merge(x, ListNode(3)) is x"
#     notes: When one list runs out, the rest of the other is already sorted, so
#       attach it whole with `a or b`. O(n + m).
# ---
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def _make(vals):
    dummy = ListNode()
    cur = dummy
    for v in vals:
        cur.next = ListNode(v)
        cur = cur.next
    return dummy.next


def _vals(head):
    res = []
    while head and len(res) <= 100:
        res.append(head.val)
        head = head.next
    return res


def _cyclic(vals, pos):
    nodes = [ListNode(v) for v in vals]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    nodes[-1].next = nodes[pos]
    return nodes[0]


# @item build-one-line
head = ListNode(1, ListNode(2, ListNode(3)))

# @item print-walk
# @setup
head = ListNode(1, ListNode(2, ListNode(3)))
# @answer
cur = head
while cur:
    print(cur.val)
    cur = cur.next
# @alt
cur = head
while cur is not None:
    print(cur.val)
    cur = cur.next

# @item count-nodes
# @setup
head = ListNode(1, ListNode(2, ListNode(3)))
# @answer
count = 0
cur = head
while cur:
    count += 1
    cur = cur.next

# @item build-dummy
# @setup
vals = [4, 5, 6]
# @answer
dummy = ListNode()
cur = dummy
for v in vals:
    cur.next = ListNode(v)
    cur = cur.next
head = dummy.next
# @alt
dummy = ListNode()
tail = dummy
for v in vals:
    tail.next = ListNode(v)
    tail = tail.next
head = dummy.next


# @item to-list
def to_list(head):
    res = []
    cur = head
    while cur:
        res.append(cur.val)
        cur = cur.next
    return res


# @item build-backwards
# @setup
vals = [7, 8, 9]
# @answer
head = None
for v in reversed(vals):
    head = ListNode(v, head)
# @alt
head = None
for v in vals[::-1]:
    head = ListNode(v, head)

# @item insert-after
# @setup
head = ListNode(1, ListNode(3, ListNode(4)))
node = head.next
x = 7
# @answer
node.next = ListNode(x, node.next)


# @item guard-second
def second(head):
    return head.next.val if head and head.next else -1


# @item none-guard-fix
def last_val(head):
    if not head:
        return None
    cur = head
    while cur.next:
        cur = cur.next
    return cur.val


# @alt
def last_val(head):
    if head is None:
        return None
    cur = head
    while cur.next:
        cur = cur.next
    return cur.val


# @item remove-all
def remove_all(head, val):
    dummy = ListNode(next=head)
    cur = dummy
    while cur.next:
        if cur.next.val == val:
            cur.next = cur.next.next
        else:
            cur = cur.next
    return dummy.next


# @alt
def remove_all(head, val):
    dummy = ListNode(0, head)
    cur = dummy
    while cur.next:
        if cur.next.val == val:
            cur.next = cur.next.next
        else:
            cur = cur.next
    return dummy.next


# @item reverse
def reverse(head):
    prev, cur = None, head
    while cur:
        nxt = cur.next
        cur.next = prev
        prev = cur
        cur = nxt
    return prev


# @alt
def reverse(head):
    prev, cur = None, head
    while cur:
        nxt = cur.next
        cur.next = prev
        prev, cur = cur, nxt
    return prev


# @item lost-next
(1, None)


# @item middle
def middle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow


# @alt
def middle(head):
    slow, fast = head, head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow


# @item has-cycle
def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False


# @alt
def has_cycle(head):
    slow, fast = head, head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False


# @item merge-sorted
def merge(a, b):
    dummy = ListNode()
    cur = dummy
    while a and b:
        if a.val <= b.val:
            cur.next = a
            a = a.next
        else:
            cur.next = b
            b = b.next
        cur = cur.next
    cur.next = a or b
    return dummy.next


# @alt
def merge(a, b):
    dummy = cur = ListNode()
    while a and b:
        if a.val <= b.val:
            cur.next = a
            a = a.next
        else:
            cur.next = b
            b = b.next
        cur = cur.next
    cur.next = a or b
    return dummy.next


# @tests
