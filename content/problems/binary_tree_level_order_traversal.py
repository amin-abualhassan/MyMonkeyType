# ---
# id: lc.binary-tree-level-order-traversal
# title: Binary Tree Level Order Traversal
# kind: problem
# topics: [binary-tree, tree, queue]
# patterns: [bfs, level-order]
# structures: [binary-tree, deque]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 102, slug: binary-tree-level-order-traversal}
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: Group the values of a binary tree by depth. Return one list per level, from
#   the root downwards, with each level read from left to right.
# notes: Freeze the level size with for _ in range(len(q)) before popping; children
#   appended during that loop belong to the next level.
# related: [algo.tree.level-order]
# ---
import random
from collections import deque
from typing import List, Optional


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


# @prefill-start
class Solution:
    def levelOrder(self, root: Optional[TreeNode]) -> List[List[int]]:
        # @prefill-end
        # @type-start
        if not root:
            return []
        res = []
        q = deque([root])
        while q:
            level = []
            for _ in range(len(q)):  # @blank
                node = q.popleft()
                level.append(node.val)
                if node.left:
                    q.append(node.left)
                if node.right:
                    q.append(node.right)
            res.append(level)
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


def brute_levels(root):
    res = []

    def walk(node, depth):
        if not node:
            return
        if depth == len(res):
            res.append([])
        res[depth].append(node.val)
        walk(node.left, depth + 1)
        walk(node.right, depth + 1)

    walk(root, 0)
    return res


def test_levels():
    s = Solution()
    root = build([8, 4, 11, None, 6, 9, None, 5, 7])
    assert s.levelOrder(root) == [[8], [4, 11], [6, 9], [5, 7]]
    assert s.levelOrder(build([0, -2, -2, -3])) == [[0], [-2, -2], [-3]]


def test_empty_single_and_skewed():
    s = Solution()
    assert s.levelOrder(None) == []
    assert s.levelOrder(TreeNode(42)) == [[42]]
    assert s.levelOrder(build([3, 2, None, 1])) == [[3], [2], [1]]


def test_random_against_brute():
    rng = random.Random(102)
    for _ in range(300):
        n = rng.randint(0, 15)
        values = [None if rng.random() < 0.3 else rng.randint(-9, 9) for _ in range(n)]
        root = build(values)
        assert Solution().levelOrder(root) == brute_levels(root)
