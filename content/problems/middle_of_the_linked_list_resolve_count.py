# ---
# id: lc.middle-of-the-linked-list.resolve-count
# title: "Middle of the Linked List (re-solve: count, then walk half)"
# kind: problem
# topics: [linked-list]
# structures: [linked-list]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 876, slug: middle-of-the-linked-list}
# complexity: {time: "O(n)", space: "O(1)"}
# variant_of: lc.middle-of-the-linked-list
# drill_type: resolve
# recall: true
# requires: [FloorDiv]
# prompt: Re-solve Middle of the Linked List from a blank editor, in this style - two
#   passes. Count the nodes into n with a first walk, then start again from head and
#   step n // 2 times; that node is the middle (the second one for an even count).
# notes: Two passes instead of one, still O(n) time and O(1) space. n // 2 steps from
#   head land on the second middle for even n, which is the one wanted.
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
        n = 0
        cur = head
        while cur:
            n += 1
            cur = cur.next
        cur = head
        for _ in range(n // 2):
            cur = cur.next
        return cur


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
    assert middle_index([9]) == 0
    assert middle_index([9, 4]) == 1
    assert middle_index([2, 4, 6]) == 1
    assert middle_index([2, 4, 6, 8, 10, 12]) == 3


def test_returns_the_node_itself():
    nodes = build([1, 1, 1, 1, 1])
    assert Solution().middleNode(nodes[0]) is nodes[2]
    assert Solution().middleNode(nodes[4]) is nodes[4]


def brute_middle(values):
    return len(values) // 2


def test_random_against_brute():
    rng = random.Random(8762)
    for _ in range(300):
        values = [rng.randint(0, 3) for _ in range(rng.randint(1, 12))]
        assert middle_index(values) == brute_middle(values)
