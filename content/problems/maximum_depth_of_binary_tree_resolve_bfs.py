# ---
# id: lc.maximum-depth-of-binary-tree.resolve-bfs
# title: "Maximum Depth of Binary Tree (re-solve: BFS by levels)"
# kind: problem
# topics: [binary-tree, tree, queue]
# patterns: [bfs, level-order]
# structures: [binary-tree, deque]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 104, slug: maximum-depth-of-binary-tree}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.maximum-depth-of-binary-tree
# drill_type: resolve
# recall: true
# requires: [deque, While]
# prompt: Re-solve Maximum Depth of Binary Tree from a blank editor, in this style - BFS
#   by levels with a deque. Return 0 for an empty tree; otherwise count the rounds,
#   each one popping exactly len(q) nodes and queueing their children.
# notes: No recursion, so no depth limit; the queue holds one level at a time (up to
#   about n / 2 nodes in a full tree). Freezing len(q) before the inner loop is what
#   keeps one level apart from the next.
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
    def maxDepth(self, root: Optional[TreeNode]) -> int:
        # @prefill-end
        # @type-start
        if not root:
            return 0
        depth = 0
        q = deque([root])
        while q:
            depth += 1
            for _ in range(len(q)):
                node = q.popleft()
                if node.left:
                    q.append(node.left)
                if node.right:
                    q.append(node.right)
        return depth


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


def brute_depth(node):
    if not node:
        return 0
    return 1 + max(brute_depth(node.left), brute_depth(node.right))


def test_edges():
    s = Solution()
    assert s.maxDepth(None) == 0
    assert s.maxDepth(TreeNode(-1)) == 1
    assert s.maxDepth(TreeNode(-1, TreeNode(-2))) == 2


def test_shapes():
    s = Solution()
    assert s.maxDepth(build([5, 3, 8, 1, 4, 7, 9])) == 3
    assert s.maxDepth(build([5, 3, None, 1, None, 0])) == 4
    chain = TreeNode(0)
    for v in range(1, 600):
        chain = TreeNode(v, chain)
    assert s.maxDepth(chain) == 600


def test_random_against_brute():
    rng = random.Random(1042)
    for _ in range(300):
        n = rng.randint(0, 15)
        values = [None if rng.random() < 0.3 else rng.randint(0, 9) for _ in range(n)]
        root = build(values)
        assert Solution().maxDepth(root) == brute_depth(root)
