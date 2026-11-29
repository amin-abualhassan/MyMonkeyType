# ---
# id: lc.invert-binary-tree.resolve-recursive
# title: "Invert Binary Tree (re-solve: recursive)"
# kind: problem
# topics: [binary-tree, tree, recursion]
# patterns: [dfs, recursion]
# structures: [binary-tree]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 226, slug: invert-binary-tree}
# complexity: {time: "O(n)", space: "O(h)"}
# variant_of: lc.invert-binary-tree
# drill_type: resolve
# recall: true
# prompt: Re-solve Invert Binary Tree from a blank editor, in this style - recursively.
#   Return None for an empty tree; otherwise swap root.left and root.right in one tuple
#   assignment, invert both children by calling invertTree, and return root.
# notes: Swapping before or after the two calls both work, since each subtree is
#   mirrored on its own. O(h) call stack.
# ---
import random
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
        root.left, root.right = root.right, root.left
        self.invertTree(root.left)
        self.invertTree(root.right)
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
    leaf = TreeNode(4)
    assert Solution().invertTree(leaf) is leaf
    assert leaf.left is None and leaf.right is None


def test_left_chain_becomes_right_chain():
    root = build([1, 2, None, 3])
    res = Solution().invertTree(root)
    assert shape(res) == (1, None, (2, None, (3, None, None)))
    full = build([4, 2, 6, 1, 3, 5, 7])
    res = Solution().invertTree(full)
    assert [res.left.val, res.right.val] == [6, 2]
    assert [res.left.left.val, res.right.right.val] == [7, 1]


def test_random_against_brute():
    rng = random.Random(2261)
    for _ in range(300):
        n = rng.randint(0, 13)
        values = [None if rng.random() < 0.25 else rng.randint(-9, 9) for _ in range(n)]
        root = build(values)
        expected = brute_mirror(root)
        res = Solution().invertTree(root)
        assert res is root
        assert shape(res) == expected
