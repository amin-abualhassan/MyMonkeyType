# ---
# id: lc.binary-tree-maximum-path-sum
# title: Binary Tree Maximum Path Sum
# kind: problem
# topics: [binary-tree, tree, dp, recursion]
# patterns: [dfs, tree-dp]
# structures: [binary-tree]
# difficulty: hard
# sources: [neetcode-150, blind-75]
# leetcode: {id: 124, slug: binary-tree-maximum-path-sum}
# complexity: {time: "O(n)", space: "O(h)"}
# prompt: A path in a binary tree is a chain of nodes linked by parent-child edges,
#   each node used at most once; it may start and end anywhere. Values can be
#   negative. Return the largest sum over all non-empty paths.
# notes: dfs returns the best downward chain from a node, dropping a negative branch
#   with max(..., 0). The best path bending at the node is node.val + left + right.
# related: [lc.diameter-of-binary-tree]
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
    def maxPathSum(self, root: Optional[TreeNode]) -> int:
        # @prefill-end
        # @type-start
        res = root.val

        def dfs(node: Optional[TreeNode]) -> int:
            nonlocal res
            if not node:
                return 0
            left = max(dfs(node.left), 0)  # @blank
            right = max(dfs(node.right), 0)
            res = max(res, node.val + left + right)  # @blank
            return node.val + max(left, right)  # @blank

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


def brute_max_path(root):
    parent, depth, nodes = {root: None}, {root: 0}, []
    stack = [root]
    while stack:
        node = stack.pop()
        nodes.append(node)
        for child in (node.left, node.right):
            if child:
                parent[child] = node
                depth[child] = depth[node] + 1
                stack.append(child)
    best = -float("inf")
    for a in nodes:
        for b in nodes:
            u, v, total = a, b, 0
            while depth[u] > depth[v]:
                total += u.val
                u = parent[u]
            while depth[v] > depth[u]:
                total += v.val
                v = parent[v]
            while u is not v:
                total += u.val + v.val
                u, v = parent[u], parent[v]
            best = max(best, total + u.val)
    return best


def test_path_sum():
    s = Solution()
    assert s.maxPathSum(build([2, -6, 5, None, None, 4, 3])) == 12
    assert s.maxPathSum(build([1, 4, -9, 3, -6])) == 8


def test_path_avoids_root():
    s = Solution()
    assert s.maxPathSum(build([-20, 8, 1, 6, 7])) == 21
    assert s.maxPathSum(build([5, -10, None, 12, 12])) == 14


def test_negative_and_single():
    s = Solution()
    assert s.maxPathSum(TreeNode(-4)) == -4
    assert s.maxPathSum(build([-5, -2, -8, -9])) == -2
    assert s.maxPathSum(TreeNode(0)) == 0


def test_random_against_brute():
    rng = random.Random(124)
    for _ in range(300):
        n = rng.randint(0, 11)
        rest = [None if rng.random() < 0.25 else rng.randint(-10, 10) for _ in range(n)]
        root = build([rng.randint(-10, 10)] + rest)
        assert Solution().maxPathSum(root) == brute_max_path(root)
