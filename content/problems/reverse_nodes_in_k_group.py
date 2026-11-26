# ---
# id: lc.reverse-nodes-in-k-group
# title: Reverse Nodes in k-Group
# kind: problem
# topics: [linked-list]
# patterns: [in-place]
# structures: [linked-list]
# difficulty: hard
# sources: [neetcode-150]
# leetcode: {id: 25, slug: reverse-nodes-in-k-group}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: Walk a linked list in consecutive blocks of k nodes and reverse the order of
#   the nodes inside every full block. A shorter block left at the end stays as it
#   is. Relink the nodes themselves (do not just swap values) and return the head.
# notes: Find the k-th node first and stop if the block is short. Reverse with prev
#   starting at the node after the block, so the block's old head ends up linked to
#   the rest; that old head is the next group_prev.
# ---
from typing import Optional


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


# @prefill-start
class Solution:
    def reverseKGroup(self, head: Optional[ListNode], k: int) -> Optional[ListNode]:
        # @prefill-end
        # @type-start
        dummy = ListNode(0, head)
        group_prev = dummy
        while True:
            kth = group_prev
            for _ in range(k):
                kth = kth.next
                if not kth:
                    return dummy.next
            group_next = kth.next
            prev, cur = group_next, group_prev.next
            while cur is not group_next:
                nxt = cur.next
                cur.next = prev
                prev = cur
                cur = nxt
            first = group_prev.next
            group_prev.next = kth
            group_prev = first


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


def run(values, k):
    return to_list(Solution().reverseKGroup(build(values), k))


def test_groups():
    assert run([1, 2, 3, 4, 5, 6, 7], 3) == [3, 2, 1, 6, 5, 4, 7]
    assert run([10, 20, 30, 40], 2) == [20, 10, 40, 30]
    assert run([4, 8, 15, 16, 23, 42], 3) == [15, 8, 4, 42, 23, 16]


def test_edges():
    assert run([], 2) == []
    assert run([9], 1) == [9]
    assert run([1, 2, 3], 1) == [1, 2, 3]
    assert run([1, 2, 3], 3) == [3, 2, 1]
    assert run([1, 2, 3], 4) == [1, 2, 3]


def test_relinks_nodes():
    head = build([7, 8, 9])
    second = head.next
    res = Solution().reverseKGroup(head, 2)
    assert res is second
    assert res.next is head
    assert head.next.val == 9
