# ---
# id: lc.maximum-depth-of-binary-tree.resolve-stack
# title: "Maximum Depth of Binary Tree (re-solve: iterative DFS with a stack)"
# kind: problem
# topics: [binary-tree, tree, stack]
# patterns: [dfs, iterative-traversal]
# structures: [binary-tree, stack]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 104, slug: maximum-depth-of-binary-tree}
# complexity: {time: "O(n)", space: "O(h)"}
# variant_of: lc.maximum-depth-of-binary-tree
# drill_type: resolve
# recall: true
# requires: [While, pop]
# prompt: Re-solve Maximum Depth of Binary Tree from a blank editor, in this style -
#   iterative DFS with a stack of (node, depth) pairs, starting from (root, 1). Pop a
#   pair; if the node exists, update res with its depth and push both children at
#   depth + 1.
# notes: Each node carries its own depth, so the visiting order does not matter. Pushing
#   None children and skipping them on pop keeps the loop short and handles an empty
#   tree with no special case.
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
        res = 0
        stack = [(root, 1)]
        while stack:
            node, depth = stack.pop()
            if node:
                res = max(res, depth)
                stack.append((node.left, depth + 1))
                stack.append((node.right, depth + 1))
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


def brute_depth(root):
    level = [root] if root else []
    depth = 0
    while level:
        depth += 1
        level = [c for node in level for c in (node.left, node.right) if c]
    return depth


def test_edges():
    s = Solution()
    assert s.maxDepth(None) == 0
    assert s.maxDepth(TreeNode(8)) == 1
    assert s.maxDepth(TreeNode(8, TreeNode(4), TreeNode(9))) == 2


def test_deepest_leaf_on_the_left():
    s = Solution()
    assert s.maxDepth(build([1, 2, 3, 4, None, None, None, 5, None, 6])) == 5
    chain = TreeNode(0)
    for v in range(1, 600):
        chain = TreeNode(v, None, chain)
    assert s.maxDepth(chain) == 600


def test_random_against_brute():
    rng = random.Random(1043)
    for _ in range(300):
        n = rng.randint(0, 15)
        values = [None if rng.random() < 0.3 else rng.randint(0, 9) for _ in range(n)]
        root = build(values)
        assert Solution().maxDepth(root) == brute_depth(root)
