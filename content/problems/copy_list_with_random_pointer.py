# ---
# id: lc.copy-list-with-random-pointer
# title: Copy List With Random Pointer
# kind: problem
# topics: [linked-list, hashing]
# patterns: [hashing]
# structures: [linked-list, hashmap]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 138, slug: copy-list-with-random-pointer}
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: Every node of a singly linked list also has a random pointer that can aim at
#   any node of the same list or at nothing. Build a deep copy made only of brand-new
#   nodes, whose next and random pointers mirror the original's shape, and return the
#   copy's head.
# notes: First pass makes a copy of every node in a dict keyed by the original; second
#   pass wires next and random through that dict. Seeding it with None -> None saves
#   the null checks.
# ---
import random
from typing import Optional


class Node:
    def __init__(self, x: int, next=None, random=None):
        self.val = int(x)
        self.next = next
        self.random = random


# @prefill-start
class Solution:
    def copyRandomList(self, head: Optional[Node]) -> Optional[Node]:
        # @prefill-end
        # @type-start
        old_to_new = {None: None}  # @blank
        cur = head
        while cur:
            old_to_new[cur] = Node(cur.val)
            cur = cur.next
        cur = head
        while cur:
            copy = old_to_new[cur]
            copy.next = old_to_new[cur.next]
            copy.random = old_to_new[cur.random]  # @blank
            cur = cur.next
        return old_to_new[head]


# @type-end


# @tests
def build(pairs):
    nodes = [Node(val) for val, _ in pairs]
    for i, (_, j) in enumerate(pairs):
        if i + 1 < len(nodes):
            nodes[i].next = nodes[i + 1]
        nodes[i].random = None if j is None else nodes[j]
    return nodes[0] if nodes else None


def nodes_of(head):
    out = []
    while head:
        out.append(head)
        head = head.next
    return out


def encode(head):
    nodes = nodes_of(head)
    index = {id(node): i for i, node in enumerate(nodes)}
    return [
        [node.val, None if node.random is None else index[id(node.random)]]
        for node in nodes
    ]


def copy_of(pairs):
    head = build(pairs)
    res = Solution().copyRandomList(head)
    originals = {id(node) for node in nodes_of(head)}
    assert all(id(node) not in originals for node in nodes_of(res))
    assert encode(head) == pairs
    return encode(res)


def test_copies():
    pairs = [[7, None], [13, 0], [11, 4], [10, 2], [1, 0]]
    assert copy_of(pairs) == pairs
    pairs = [[3, 2], [-1, 2], [5, 2]]
    assert copy_of(pairs) == pairs
    pairs = [[4, 1], [4, 0]]
    assert copy_of(pairs) == pairs


def test_edges():
    assert Solution().copyRandomList(None) is None
    assert copy_of([[0, None]]) == [[0, None]]
    assert copy_of([[8, 0]]) == [[8, 0]]


def test_copy_is_independent():
    head = build([[1, 1], [2, None]])
    res = Solution().copyRandomList(head)
    head.next.val = 99
    head.random = None
    assert res.next.val == 2
    assert res.random is res.next


def brute_copy(pairs):
    return [[val, j] for val, j in pairs]


def test_random_against_brute():
    rng = random.Random(138)
    for _ in range(300):
        n = rng.randint(0, 7)
        pairs = [
            [rng.randint(-5, 5), rng.choice([None] + list(range(n)))] for _ in range(n)
        ]
        assert copy_of(pairs) == brute_copy(pairs)
