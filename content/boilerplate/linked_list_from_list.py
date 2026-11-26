# ---
# id: bp.linked-list-from-list
# title: Build a linked list from a Python list, and back
# kind: boilerplate
# topics: [linked-list]
# structures: [linked-list, list]
# difficulty: easy
# sources: [core]
# tags: [leetcode, test-helper, dummy-node]
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: Write build_linked_list(values) that links the values into ListNodes and
#   returns the head (None when empty), and linked_list_to_list(head) that walks the
#   nodes back into a Python list.
# notes: A dummy head removes the empty-list special case; append at cur.next, step
#   cur forward, return dummy.next.
# related: [bp.list-node]
# ---


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


# @type-start
def build_linked_list(values: list[int]) -> ListNode | None:
    dummy = ListNode()
    cur = dummy
    for v in values:
        cur.next = ListNode(v)
        cur = cur.next
    return dummy.next


def linked_list_to_list(head: ListNode | None) -> list[int]:
    res = []
    cur = head
    while cur:
        res.append(cur.val)
        cur = cur.next
    return res


# @type-end


# @tests
def test_round_trip():
    values = [4, -1, 4, 0]
    head = build_linked_list(values)
    assert head.val == 4
    assert head.next.next.val == 4
    assert head.next.next.next.next is None
    assert linked_list_to_list(head) == values


def test_empty_and_single():
    assert build_linked_list([]) is None
    assert linked_list_to_list(None) == []
    one = build_linked_list([7])
    assert one.val == 7
    assert one.next is None
