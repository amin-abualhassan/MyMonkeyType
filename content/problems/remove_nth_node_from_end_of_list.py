# ---
# id: lc.remove-nth-node-from-end-of-list
# title: Remove Nth Node From End of List
# kind: problem
# topics: [linked-list]
# patterns: [two-pointers]
# structures: [linked-list]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 19, slug: remove-nth-node-from-end-of-list}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: Unlink the node that sits n places from the tail of a singly linked list
#   (n = 1 is the last node; n never exceeds the length) and return the head of what
#   is left, which may be an empty list. Aim for a single pass.
# notes: Start l on a dummy before head and move r n steps ahead; when r falls off the
#   end, l sits just before the node to drop. The dummy covers removing the head.
# blanks: ["l.next = l.next.next"]
# ---
import random
from typing import Optional


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


# @prefill-start
class Solution:
    def removeNthFromEnd(self, head: Optional[ListNode], n: int) -> Optional[ListNode]:
        # @prefill-end
        # @type-start
        dummy = ListNode(0, head)
        l, r = dummy, head
        for _ in range(n):
            r = r.next
        while r:
            l = l.next
            r = r.next
        l.next = l.next.next
        return dummy.next


# @type-end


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


def run(values, n):
    return to_list(Solution().removeNthFromEnd(build(values), n))


def test_removes():
    assert run([4, 8, 15, 16, 23], 2) == [4, 8, 15, 23]
    assert run([4, 8, 15, 16, 23], 1) == [4, 8, 15, 16]
    assert run([5, 5, 5], 2) == [5, 5]


def test_edges():
    assert Solution().removeNthFromEnd(build([3]), 1) is None
    assert run([1, 2], 2) == [2]
    assert run([1, 2], 1) == [1]
    assert run([9, 8, 7, 6], 4) == [8, 7, 6]


def test_keeps_other_nodes():
    head = build([1, 2, 3])
    third = head.next.next
    res = Solution().removeNthFromEnd(head, 2)
    assert res is head
    assert head.next is third


def brute_remove(values, n):
    out = values[:]
    del out[len(out) - n]
    return out


def test_random_against_brute():
    rng = random.Random(19)
    for _ in range(300):
        values = [rng.randint(-9, 9) for _ in range(rng.randint(1, 9))]
        n = rng.randint(1, len(values))
        assert run(values, n) == brute_remove(values, n)
