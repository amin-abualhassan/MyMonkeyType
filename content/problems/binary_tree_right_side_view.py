# ---
# id: lc.binary-tree-right-side-view
# title: Binary Tree Right Side View
# kind: problem
# topics: [binary-tree, tree, queue]
# patterns: [bfs, level-order]
# structures: [binary-tree, deque]
# difficulty: medium
# sources: [neetcode-150, grind-75]
# leetcode: {id: 199, slug: binary-tree-right-side-view}
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: Stand to the right of a binary tree and look left. List the values you can
#   see from top to bottom, which is the rightmost node of every depth.
# notes: BFS by level; when a level starts, the last node in the queue is its
#   rightmost one. A deeper node on the left is visible when the right side is short.
# related: [lc.binary-tree-level-order-traversal]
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
    def rightSideView(self, root: Optional[TreeNode]) -> List[int]:
        # @prefill-end
        # @type-start
        if not root:
            return []
        res = []
        q = deque([root])
        while q:
            res.append(q[-1].val)  # @blank
            for _ in range(len(q)):
                node = q.popleft()
                if node.left:
                    q.append(node.left)
                if node.right:
                    q.append(node.right)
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


def brute_right_view(root):
    last = {}

    def walk(node, depth):
        if not node:
            return
        last[depth] = node.val
        walk(node.left, depth + 1)
        walk(node.right, depth + 1)

    walk(root, 0)
    return [last[d] for d in range(len(last))]


def test_view():
    s = Solution()
    assert s.rightSideView(build([10, 6, 14, 3, 8, None, None, None, None, 7])) == [
        10,
        14,
        8,
        7,
    ]
    assert s.rightSideView(build([1, 2, 3, 4])) == [1, 3, 4]


def test_empty_single_and_left_chain():
    s = Solution()
    assert s.rightSideView(None) == []
    assert s.rightSideView(TreeNode(-5)) == [-5]
    assert s.rightSideView(TreeNode(9, TreeNode(8, TreeNode(7)))) == [9, 8, 7]


def test_random_against_brute():
    rng = random.Random(199)
    for _ in range(300):
        n = rng.randint(0, 15)
        values = [None if rng.random() < 0.3 else rng.randint(-9, 9) for _ in range(n)]
        root = build(values)
        assert Solution().rightSideView(root) == brute_right_view(root)
