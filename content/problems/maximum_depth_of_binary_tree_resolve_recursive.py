# ---
# id: lc.maximum-depth-of-binary-tree.resolve-recursive
# title: "Maximum Depth of Binary Tree (re-solve: recursive)"
# kind: problem
# topics: [binary-tree, tree, recursion]
# patterns: [dfs, recursion]
# structures: [binary-tree]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 104, slug: maximum-depth-of-binary-tree}
# complexity: {time: "O(n)", space: "O(h)"}
# variant_of: lc.maximum-depth-of-binary-tree
# drill_type: resolve
# recall: true
# forbids: [While, deque]
# prompt: Re-solve Maximum Depth of Binary Tree from a blank editor, in this style -
#   recursively. An empty tree has depth 0; otherwise the depth is 1 plus the larger of
#   the two subtree depths, both found by calling maxDepth itself.
# notes: Two lines and O(h) call stack. A very deep, skewed tree can hit Python's
#   recursion limit, which the queue and stack styles avoid.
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
        return 1 + max(self.maxDepth(root.left), self.maxDepth(root.right))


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
    assert s.maxDepth(TreeNode(3)) == 1
    assert s.maxDepth(TreeNode(3, None, TreeNode(4))) == 2


def test_shapes():
    s = Solution()
    assert s.maxDepth(build([1, 2, 3, 4, 5, 6, 7])) == 3
    assert s.maxDepth(build([1, None, 2, None, 3, None, 4, None, 5, None, 6])) == 6
    assert s.maxDepth(build([0, 0, 0, None, None, 0, None, 0])) == 4


def test_random_against_brute():
    rng = random.Random(1041)
    for _ in range(300):
        n = rng.randint(0, 15)
        values = [None if rng.random() < 0.3 else rng.randint(0, 9) for _ in range(n)]
        root = build(values)
        assert Solution().maxDepth(root) == brute_depth(root)
