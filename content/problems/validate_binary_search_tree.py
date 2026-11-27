# ---
# id: lc.validate-binary-search-tree
# title: Validate Binary Search Tree
# kind: problem
# topics: [bst, binary-tree, tree, recursion]
# patterns: [dfs, recursion]
# structures: [bst, binary-tree]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 98, slug: validate-binary-search-tree}
# blanks: ["dfs(node.left, lo, node.val)", "dfs(node.right, node.val, hi)"]
# complexity: {time: "O(n)", space: "O(h)"}
# prompt: Check whether a binary tree is a valid binary search tree. Every value in a
#   node's left subtree must be strictly smaller than the node, every value in its
#   right subtree strictly larger; equal values make it invalid.
# notes: Comparing a node with its children is not enough. Pass down the open interval
#   (lo, hi) the subtree must fit in: going left tightens hi, going right tightens lo.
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
    def isValidBST(self, root: Optional[TreeNode]) -> bool:
        # @prefill-end
        # @type-start
        def dfs(node: Optional[TreeNode], lo: float, hi: float) -> bool:
            if not node:
                return True
            if not (lo < node.val < hi):  # @blank
                return False
            return dfs(node.left, lo, node.val) and dfs(node.right, node.val, hi)

        return dfs(root, -float("inf"), float("inf"))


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


def insert(root, val):
    if not root:
        return TreeNode(val)
    if val < root.val:
        root.left = insert(root.left, val)
    else:
        root.right = insert(root.right, val)
    return root


def nodes_of(root):
    out = []
    stack = [root] if root else []
    while stack:
        node = stack.pop()
        out.append(node)
        stack.extend(c for c in (node.left, node.right) if c)
    return out


def brute_valid(root):
    vals = []

    def walk(node):
        if node:
            walk(node.left)
            vals.append(node.val)
            walk(node.right)

    walk(root)
    return all(a < b for a, b in zip(vals, vals[1:]))


def test_valid():
    s = Solution()
    assert s.isValidBST(build([8, 4, 12, 2, 6, 10, 14])) is True
    assert s.isValidBST(build([8, 4, 12, 2, 9, 10, 14])) is False
    assert s.isValidBST(build([10, 5, 15, None, None, 6, 20])) is False


def test_duplicates_are_invalid():
    s = Solution()
    assert s.isValidBST(TreeNode(2, TreeNode(2))) is False
    assert s.isValidBST(TreeNode(2, None, TreeNode(2))) is False
    assert s.isValidBST(TreeNode(2, TreeNode(1), TreeNode(3))) is True


def test_empty_single_and_extremes():
    s = Solution()
    assert s.isValidBST(None) is True
    assert s.isValidBST(TreeNode(-(2**31))) is True
    assert s.isValidBST(TreeNode(-(2**31), None, TreeNode(2**31 - 1))) is True
    assert s.isValidBST(TreeNode(2**31 - 1, TreeNode(2**31 - 1))) is False


def test_random_against_brute():
    rng = random.Random(98)
    valid = 0
    for _ in range(400):
        if rng.random() < 0.5:
            root = None
            for v in rng.sample(range(-15, 16), rng.randint(1, 12)):
                root = insert(root, v)
            if rng.random() < 0.6:
                rng.choice(nodes_of(root)).val += rng.choice([-3, -1, 1, 3])
        else:
            n = rng.randint(0, 8)
            values = [
                None if rng.random() < 0.3 else rng.randint(0, 6) for _ in range(n)
            ]
            root = build(values)
        expected = brute_valid(root)
        valid += expected
        assert Solution().isValidBST(root) is expected
    assert 50 < valid < 350
