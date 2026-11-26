# ---
# id: bp.list-node
# title: ListNode, LeetCode's singly linked list node
# kind: boilerplate
# topics: [linked-list]
# structures: [linked-list]
# difficulty: easy
# sources: [core]
# tags: [leetcode, node-class]
# prompt: Write LeetCode's singly linked list node class with val (default 0) and
#   next (default None).
# notes: Exactly LeetCode's shape - val=0 and next=None as keyword defaults - so
#   ListNode() works as a dummy head.
# related: [bp.linked-list-from-list]
# ---


# @type-start
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


# @type-end


# @tests
def test_defaults():
    dummy = ListNode()
    assert dummy.val == 0
    assert dummy.next is None


def test_chain():
    head = ListNode(1, ListNode(2, ListNode(-3)))
    assert head.val == 1
    assert head.next.val == 2
    assert head.next.next.val == -3
    assert head.next.next.next is None


def test_keyword_arguments():
    tail = ListNode(val=5)
    head = ListNode(next=tail)
    assert head.val == 0
    assert head.next is tail
