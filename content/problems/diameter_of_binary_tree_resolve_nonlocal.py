# ---
# id: lc.diameter-of-binary-tree.resolve-nonlocal
# title: "Diameter of Binary Tree (re-solve: dfs height with a nonlocal best)"
# kind: problem
# topics: [binary-tree, tree, recursion]
# patterns: [dfs, tree-dp]
# structures: [binary-tree]
# difficulty: easy
# sources: [neetcode-150, grind-75]
# leetcode: {id: 543, slug: diameter-of-binary-tree}
# complexity: {time: "O(n)", space: "O(h)"}
# variant_of: lc.diameter-of-binary-tree
# drill_type: resolve
# recall: true
# requires: [Nonlocal]
# prompt: Re-solve Diameter of Binary Tree from a blank editor, in this style - a nested
#   dfs that returns a subtree's height (0 for None) and updates a nonlocal res with
#   left + right at every node; return res after dfs(root).
# notes: dfs answers one question (height) and records the other (best path) on the
#   side. Forgetting `nonlocal res` makes the assignment create a local and fail.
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
    def diameterOfBinaryTree(self, root: Optional[TreeNode]) -> int:
        # @prefill-end
        # @type-start
        res = 0

        def dfs(node: Optional[TreeNode]) -> int:
            nonlocal res
            if not node:
                return 0
            left = dfs(node.left)
            right = dfs(node.right)
            res = max(res, left + right)
            return 1 + max(left, right)

        dfs(root)
        return res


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


def brute_diameter(root):
    best = 0
    stack = [root] if root else []
    while stack:
        node = stack.pop()
        best = max(best, brute_height(node.left) + brute_height(node.right))
        stack.extend(c for c in (node.left, node.right) if c)
    return best


def test_edges():
    s = Solution()
    assert s.diameterOfBinaryTree(None) == 0
    assert s.diameterOfBinaryTree(TreeNode(1)) == 0
    assert s.diameterOfBinaryTree(TreeNode(1, TreeNode(2))) == 1
    assert s.diameterOfBinaryTree(TreeNode(1, TreeNode(2), TreeNode(3))) == 2


def test_best_path_below_the_root():
    deep = TreeNode(
        0,
        TreeNode(1, TreeNode(2, TreeNode(3))),
        TreeNode(4, None, TreeNode(5, None, TreeNode(6))),
    )
    root = TreeNode(9, deep)
    assert Solution().diameterOfBinaryTree(root) == 6
    assert Solution().diameterOfBinaryTree(build([1, 2, 3, 4, 5, 6, 7])) == 4


def test_random_against_brute():
    rng = random.Random(5431)
    for _ in range(300):
        n = rng.randint(0, 15)
        values = [None if rng.random() < 0.3 else rng.randint(0, 9) for _ in range(n)]
        root = build(values)
        assert Solution().diameterOfBinaryTree(root) == brute_diameter(root)
