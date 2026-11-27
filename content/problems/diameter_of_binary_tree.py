# ---
# id: lc.diameter-of-binary-tree
# title: Diameter of Binary Tree
# kind: problem
# topics: [binary-tree, tree, recursion]
# patterns: [dfs, tree-dp]
# structures: [binary-tree]
# difficulty: easy
# sources: [neetcode-150, grind-75]
# leetcode: {id: 543, slug: diameter-of-binary-tree}
# complexity: {time: "O(n)", space: "O(h)"}
# prompt: Find the length, counted in edges, of the longest path between any two
#   nodes of a binary tree. The path does not have to pass through the root.
# notes: The longest path that bends at a node has length left height + right height;
#   keep a running max of that while dfs returns 1 + max(left, right) to the parent.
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
            res = max(res, left + right)  # @blank
            return 1 + max(left, right)  # @blank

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


def brute_diameter(root):
    adj = {}
    stack = [root] if root else []
    while stack:
        node = stack.pop()
        adj.setdefault(node, [])
        for child in (node.left, node.right):
            if child:
                adj[node].append(child)
                adj.setdefault(child, []).append(node)
                stack.append(child)
    best = 0
    for start in adj:
        dist = {start: 0}
        q = [start]
        for u in q:
            for v in adj[u]:
                if v not in dist:
                    dist[v] = dist[u] + 1
                    q.append(v)
        best = max(best, max(dist.values()))
    return best


def test_diameter():
    s = Solution()
    assert s.diameterOfBinaryTree(build([10, -3, 7, 0, 5])) == 3
    assert s.diameterOfBinaryTree(build([5, None, 8])) == 1


def test_longest_path_skips_root():
    left = TreeNode(
        2,
        TreeNode(3, TreeNode(4, TreeNode(5))),
        TreeNode(6, None, TreeNode(7, None, TreeNode(8))),
    )
    root = TreeNode(1, left, TreeNode(9))
    assert Solution().diameterOfBinaryTree(root) == 6


def test_empty_single_and_chain():
    s = Solution()
    assert s.diameterOfBinaryTree(None) == 0
    assert s.diameterOfBinaryTree(TreeNode(-4)) == 0
    assert s.diameterOfBinaryTree(build([1, None, 2, None, 3, None, 4])) == 3


def test_random_against_brute():
    rng = random.Random(543)
    for _ in range(300):
        n = rng.randint(0, 14)
        values = [None if rng.random() < 0.3 else rng.randint(0, 9) for _ in range(n)]
        root = build(values)
        assert Solution().diameterOfBinaryTree(root) == brute_diameter(root)
