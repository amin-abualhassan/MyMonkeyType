# ---
# id: lc.invert-binary-tree.resolve-bfs
# title: "Invert Binary Tree (re-solve: BFS with a deque)"
# kind: problem
# topics: [binary-tree, tree, queue]
# patterns: [bfs]
# structures: [binary-tree, deque]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 226, slug: invert-binary-tree}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.invert-binary-tree
# drill_type: resolve
# recall: true
# requires: [deque, While]
# prompt: Re-solve Invert Binary Tree from a blank editor, in this style - BFS with a
#   deque. Return None for an empty tree; otherwise pop each node, swap its two
#   children, queue the children that exist, and return root at the end.
# notes: Every node is swapped exactly once whatever the visiting order, so a queue
#   works as well as recursion and has no depth limit; it holds up to one full level.
# ---
import random
from collections import deque
from typing import Optional


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


# @prefill-start
class Solution:
    def invertTree(self, root: Optional[TreeNode]) -> Optional[TreeNode]:
        # @prefill-end
        # @type-start
        if not root:
            return None
        q = deque([root])
        while q:
            node = q.popleft()
            node.left, node.right = node.right, node.left
            if node.left:
                q.append(node.left)
            if node.right:
                q.append(node.right)
        return root


# @type-end


# @tests
def build(values):
    if not values:
        return None
    nodes = [None if v is None else TreeNode(v) for v in values]
    kids = iter(nodes[1:])
    for node in nodes:
        if node is None:
            continue
        node.left = next(kids, None)
        node.right = next(kids, None)
    return nodes[0]


def shape(node):
    if not node:
        return None
    return (node.val, shape(node.left), shape(node.right))


def brute_mirror(node):
    if not node:
        return None
    return (node.val, brute_mirror(node.right), brute_mirror(node.left))


def test_edges():
    assert Solution().invertTree(None) is None
    leaf = TreeNode(-7)
    assert Solution().invertTree(leaf) is leaf
    root = TreeNode(1, None, TreeNode(2))
    assert shape(Solution().invertTree(root)) == (1, (2, None, None), None)


def test_full_tree_and_twice():
    root = build([10, 5, 15, 3, 7, 12, 18])
    s = Solution()
    res = s.invertTree(root)
    assert shape(res) == (
        10,
        (15, (18, None, None), (12, None, None)),
        (5, (7, None, None), (3, None, None)),
    )
    before = shape(build([1, 2, 3, None, 4]))
    assert shape(s.invertTree(s.invertTree(build([1, 2, 3, None, 4])))) == before


def test_random_against_brute():
    rng = random.Random(2262)
    for _ in range(300):
        n = rng.randint(0, 13)
        values = [None if rng.random() < 0.25 else rng.randint(-9, 9) for _ in range(n)]
        root = build(values)
        expected = brute_mirror(root)
        res = Solution().invertTree(root)
        assert res is root
        assert shape(res) == expected
