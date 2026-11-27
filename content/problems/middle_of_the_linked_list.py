# ---
# id: lc.middle-of-the-linked-list
# title: Middle of the Linked List
# kind: problem
# topics: [linked-list]
# patterns: [fast-slow-pointers]
# structures: [linked-list]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 876, slug: middle-of-the-linked-list}
# related: [pattern.fast-slow-pointers, lc.reorder-list]
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: Return the node in the centre of a non-empty singly linked list. With an even
#   number of nodes there are two centre nodes; return the later one.
# notes: Move slow one step and fast two; when fast can no longer jump, slow is at the
#   middle. Looping while fast and fast.next lands on the second middle for even sizes.
# blanks: ["fast and fast.next"]
# ---
import random
from typing import Optional


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


# @prefill-start
class Solution:
    def middleNode(self, head: Optional[ListNode]) -> Optional[ListNode]:
        # @prefill-end
        # @type-start
        slow = fast = head
        while fast and fast.next:
            slow = slow.next
            fast = fast.next.next
        return slow


# @type-end


# @tests
def build(values):
    nodes = [ListNode(v) for v in values]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    return nodes


def middle_index(values):
    nodes = build(values)
    res = Solution().middleNode(nodes[0])
    return next(i for i, node in enumerate(nodes) if node is res)


def test_odd_and_even():
    assert middle_index([4, 9, 2, 6, 1]) == 2
    assert middle_index([4, 9, 2, 6]) == 2
    assert middle_index([3, 3, 3, 3, 3, 3]) == 3


def test_edges():
    assert middle_index([8]) == 0
    assert middle_index([8, 5]) == 1
    assert middle_index([1, 2, 3]) == 1


def test_returns_node_not_value():
    nodes = build([5, 7, 5])
    assert Solution().middleNode(nodes[0]) is nodes[1]
    assert Solution().middleNode(nodes[1]) is nodes[2]


def brute_middle(values):
    return len(values) // 2


def test_random_against_brute():
    rng = random.Random(876)
    for _ in range(300):
        values = [rng.randint(0, 4) for _ in range(rng.randint(1, 11))]
        assert middle_index(values) == brute_middle(values)
