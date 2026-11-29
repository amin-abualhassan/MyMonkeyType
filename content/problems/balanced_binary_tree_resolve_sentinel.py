# ---
# id: lc.balanced-binary-tree.resolve-sentinel
# title: "Balanced Binary Tree (re-solve: height with -1 for unbalanced)"
# kind: problem
# topics: [binary-tree, tree, recursion]
# patterns: [dfs, recursion]
# structures: [binary-tree]
# difficulty: easy
# sources: [neetcode-150, grind-75]
# leetcode: {id: 110, slug: balanced-binary-tree}
# complexity: {time: "O(n)", space: "O(h)"}
# variant_of: lc.balanced-binary-tree
# drill_type: resolve
# recall: true
# requires: [USub]
# prompt: Re-solve Balanced Binary Tree from a blank editor, in this style - a nested
#   dfs that returns a subtree's height, or -1 once any subtree below is unbalanced
#   (a child already -1, or child heights more than 1 apart); the tree is balanced when
#   dfs(root) != -1.
# notes: One int carries both answers, since a real height is never negative. The -1
#   check must come before the height comparison, or -1 would pass as a small height.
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
    def isBalanced(self, root: Optional[TreeNode]) -> bool:
        # @prefill-end
        # @type-start
        def dfs(node: Optional[TreeNode]) -> int:
            if not node:
                return 0
            left = dfs(node.left)
            right = dfs(node.right)
            if left == -1 or right == -1 or abs(left - right) > 1:
                return -1
            return 1 + max(left, right)

        return dfs(root) != -1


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


def brute_height(node):
    if not node:
        return 0
    return 1 + max(brute_height(node.left), brute_height(node.right))


def brute_balanced(node):
    if not node:
        return True
    return (
        abs(brute_height(node.left) - brute_height(node.right)) <= 1
        and brute_balanced(node.left)
        and brute_balanced(node.right)
    )


def test_edges():
    s = Solution()
    assert s.isBalanced(None) is True
    assert s.isBalanced(TreeNode(1)) is True
    assert s.isBalanced(TreeNode(1, None, TreeNode(2))) is True
    assert s.isBalanced(TreeNode(1, None, TreeNode(2, None, TreeNode(3)))) is False


def test_unbalanced_deep_inside():
    s = Solution()
    lopsided = TreeNode(2, TreeNode(3, TreeNode(4)))
    other = TreeNode(5, TreeNode(6), TreeNode(7, TreeNode(8)))
    assert s.isBalanced(TreeNode(1, lopsided, other)) is False
    assert s.isBalanced(build([1, 2, 3, 4, 5, 6, None, 7])) is True


def test_random_against_brute():
    rng = random.Random(1101)
    balanced = 0
    for _ in range(300):
        n = rng.randint(0, 13)
        values = [None if rng.random() < 0.25 else rng.randint(0, 9) for _ in range(n)]
        root = build(values)
        expected = brute_balanced(root)
        balanced += expected
        assert Solution().isBalanced(root) is expected
    assert 30 < balanced < 270
