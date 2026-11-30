# ---
# id: lc.middle-of-the-linked-list.resolve-slow-fast
# title: "Middle of the Linked List (re-solve: slow and fast pointers)"
# kind: problem
# topics: [linked-list]
# patterns: [fast-slow-pointers]
# structures: [linked-list]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 876, slug: middle-of-the-linked-list}
# complexity: {time: "O(n)", space: "O(1)"}
# variant_of: lc.middle-of-the-linked-list
# drill_type: resolve
# recall: true
# forbids: [FloorDiv]
# prompt: Re-solve Middle of the Linked List from a blank editor, in this style - slow
#   and fast pointers from head; while fast and fast.next exist, slow takes one step and
#   fast two. slow ends on the middle (the second middle for an even count).
# notes: One pass and O(1) space. The guard `fast and fast.next` picks the second middle
#   for even lengths; guarding on fast.next.next instead would stop one node early.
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


def test_edges():
    assert middle_index([5]) == 0
    assert middle_index([5, 6]) == 1
    assert middle_index([1, 2, 3, 4, 5, 6, 7]) == 3
    assert middle_index([1, 2, 3, 4, 5, 6, 7, 8]) == 4


def test_returns_the_node_itself():
    nodes = build([0, 0, 0, 0])
    assert Solution().middleNode(nodes[0]) is nodes[2]
    assert Solution().middleNode(nodes[3]) is nodes[3]


def brute_middle(values):
    return len(values) // 2


def test_random_against_brute():
    rng = random.Random(8761)
    for _ in range(300):
        values = [rng.randint(0, 3) for _ in range(rng.randint(1, 12))]
        assert middle_index(values) == brute_middle(values)
