# ---
# id: lc.maximum-depth-of-binary-tree
# title: Maximum Depth of Binary Tree
# kind: problem
# topics: [binary-tree, tree, recursion]
# patterns: [dfs, recursion]
# structures: [binary-tree]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 104, slug: maximum-depth-of-binary-tree}
# complexity: {time: "O(n)", space: "O(h)"}
# prompt: Count the nodes on the longest downward path from the root of a binary tree
#   to any leaf. An empty tree has depth 0.
# notes: The depth of a tree is one (for the node itself) plus the deeper of its two
#   subtrees; the empty tree is the base case with depth 0.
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
    def maxDepth(self, root: Optional[TreeNode]) -> int:
        # @prefill-end
        # @type-start
        if not root:
            return 0
        return 1 + max(self.maxDepth(root.left), self.maxDepth(root.right))  # @blank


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


def brute_depth(root):
    best = 0
    stack = [(root, 1)] if root else []
    while stack:
        node, depth = stack.pop()
        best = max(best, depth)
        for child in (node.left, node.right):
            if child:
                stack.append((child, depth + 1))
    return best


def test_depth():
    s = Solution()
    assert s.maxDepth(build([6, 9, 1, 4, None, None, None, 8])) == 4
    assert s.maxDepth(build([2, -2, 7])) == 2


def test_empty_single_and_skewed():
    s = Solution()
    assert s.maxDepth(None) == 0
    assert s.maxDepth(TreeNode(0)) == 1
    left = TreeNode(1, TreeNode(2, TreeNode(3, TreeNode(4, TreeNode(5)))))
    assert s.maxDepth(left) == 5
    assert s.maxDepth(build([1, None, 1, None, 1])) == 3


def test_random_against_brute():
    rng = random.Random(104)
    for _ in range(300):
        n = rng.randint(0, 14)
        values = [None if rng.random() < 0.3 else rng.randint(-5, 5) for _ in range(n)]
        root = build(values)
        assert Solution().maxDepth(root) == brute_depth(root)
