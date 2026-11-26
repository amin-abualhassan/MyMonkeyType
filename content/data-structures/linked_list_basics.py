# ---
# id: ds.linked-list
# title: Linked list basics
# kind: data-structure
# topics: [linked-list]
# structures: [linked-list]
# difficulty: easy
# sources: [core]
# complexity: {time: "O(n)", space: "O(1)"}
# notes: Singly linked list moves on ListNode(val, next); keep the prev / cur / nxt
#   and slow / fast names identical every time.
# items:
#   - id: reverse
#     title: Reverse a linked list (iterative)
#     patterns: [in-place]
#     prompt: Reverse a singly linked list in place and return the new head.
#     notes: Save cur.next in nxt before flipping the pointer, then step prev and cur
#       forward together; prev ends up as the new head.
#   - id: merge-two-sorted
#     title: Merge two sorted linked lists
#     patterns: [two-pointers]
#     prompt: Splice two ascending linked lists into one ascending list and return
#       its head.
#     notes: A dummy head removes the empty-list special case; when one list runs out,
#       attach the rest of the other in one step.
#   - id: middle
#     title: Middle node (slow and fast pointers)
#     patterns: [fast-slow-pointers]
#     prompt: Return the middle node of a linked list; for an even length, the second
#       of the two middle nodes.
#     notes: fast moves two steps per slow step, so slow is halfway when fast runs
#       off the end.
#   - id: has-cycle
#     title: Detect a cycle (Floyd)
#     topics: [linked-list, cycle]
#     patterns: [fast-slow-pointers]
#     prompt: Return whether following next pointers from head ever loops back.
#     notes: In a loop the fast pointer gains one node per step on the slow one, so
#       they must meet; compare nodes with `is`, not values.
# ---


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


# @item reverse
def reverse_list(head: ListNode | None) -> ListNode | None:
    prev, cur = None, head
    while cur:
        nxt = cur.next
        cur.next = prev
        prev, cur = cur, nxt
    return prev


# @item merge-two-sorted
def merge_two_lists(l1: ListNode | None, l2: ListNode | None) -> ListNode | None:
    dummy = cur = ListNode()
    while l1 and l2:
        if l1.val <= l2.val:
            cur.next = l1
            l1 = l1.next
        else:
            cur.next = l2
            l2 = l2.next
        cur = cur.next
    cur.next = l1 or l2
    return dummy.next


# @item middle
def middle_node(head: ListNode | None) -> ListNode | None:
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow


# @item has-cycle
def has_cycle(head: ListNode | None) -> bool:
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False


# @tests
def build(values):
    dummy = cur = ListNode()
    for v in values:
        cur.next = ListNode(v)
        cur = cur.next
    return dummy.next


def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out


def test_reverse():
    assert to_list(reverse_list(build([1, 2, 3, 4]))) == [4, 3, 2, 1]
    assert reverse_list(None) is None
    assert to_list(reverse_list(build([7]))) == [7]


def test_merge_two_sorted():
    merged = merge_two_lists(build([1, 4, 6]), build([2, 4, 9, 10]))
    assert to_list(merged) == [1, 2, 4, 4, 6, 9, 10]
    assert merge_two_lists(None, None) is None
    assert to_list(merge_two_lists(None, build([3, 5]))) == [3, 5]
    a, b = build([2]), build([2])
    head = merge_two_lists(a, b)
    assert head is a and head.next is b


def test_middle():
    assert middle_node(build([1, 2, 3, 4, 5])).val == 3
    assert middle_node(build([1, 2, 3, 4])).val == 3
    assert middle_node(build([8])).val == 8
    assert middle_node(None) is None


def test_has_cycle():
    assert has_cycle(None) is False
    assert has_cycle(build([1, 2, 3])) is False
    head = build([1, 2, 3, 4])
    head.next.next.next.next = head.next
    assert has_cycle(head) is True
    solo = ListNode(1)
    solo.next = solo
    assert has_cycle(solo) is True
    assert has_cycle(build([5, 5, 5])) is False
