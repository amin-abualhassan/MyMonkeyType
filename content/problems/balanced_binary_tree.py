# ---
# id: lc.balanced-binary-tree
# title: Balanced Binary Tree
# kind: problem
# topics: [binary-tree, tree, recursion]
# patterns: [dfs, recursion]
# structures: [binary-tree]
# difficulty: easy
# sources: [neetcode-150, grind-75]
# leetcode: {id: 110, slug: balanced-binary-tree}
# complexity: {time: "O(n)", space: "O(h)"}
# prompt: Decide whether a binary tree is height-balanced, meaning that at every node
#   the heights of its left and right subtrees differ by at most one.
# notes: One bottom-up pass. dfs returns a subtree's height, or -1 as soon as any
#   subtree below is unbalanced, so no height is computed twice (O(n), not O(n^2)).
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
            if left == -1 or right == -1 or abs(left - right) > 1:  # @blank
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


def height(node):
    if not node:
        return 0
    return 1 + max(height(node.left), height(node.right))


def brute_balanced(node):
    if not node:
        return True
    return (
        abs(height(node.left) - height(node.right)) <= 1
        and brute_balanced(node.left)
        and brute_balanced(node.right)
    )


def test_balanced():
    s = Solution()
    assert s.isBalanced(build([8, 4, 12, 2, None, 10, 14, 1])) is False
    assert s.isBalanced(build([8, 4, 12, 2, None, 10, 14])) is True
    assert s.isBalanced(build([1, 2, None, 3])) is False


def test_unbalanced_below_a_level_root():
    left = TreeNode(2, TreeNode(3, TreeNode(4)))
    right = TreeNode(5, None, TreeNode(6, None, TreeNode(7)))
    assert Solution().isBalanced(TreeNode(1, left, right)) is False


def test_empty_and_single():
    s = Solution()
    assert s.isBalanced(None) is True
    assert s.isBalanced(TreeNode(0)) is True
    assert s.isBalanced(TreeNode(0, TreeNode(-1))) is True


def test_random_against_brute():
    rng = random.Random(110)
    balanced = 0
    for _ in range(300):
        n = rng.randint(0, 12)
        values = [None if rng.random() < 0.25 else rng.randint(0, 9) for _ in range(n)]
        root = build(values)
        expected = brute_balanced(root)
        balanced += expected
        assert Solution().isBalanced(root) is expected
    assert 30 < balanced < 270
