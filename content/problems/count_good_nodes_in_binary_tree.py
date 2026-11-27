# ---
# id: lc.count-good-nodes-in-binary-tree
# title: Count Good Nodes in Binary Tree
# kind: problem
# topics: [binary-tree, tree, recursion]
# patterns: [dfs, recursion]
# structures: [binary-tree]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 1448, slug: count-good-nodes-in-binary-tree}
# complexity: {time: "O(n)", space: "O(h)"}
# prompt: Call a node of a binary tree good when no node on the path from the root down
#   to it holds a larger value. Count the good nodes; the root is always good.
# notes: Carry the largest value seen so far down the dfs. A node is good when
#   node.val >= that max (ties count), then the children get max(max_val, node.val).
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
    def goodNodes(self, root: TreeNode) -> int:
        # @prefill-end
        # @type-start
        def dfs(node: Optional[TreeNode], max_val: int) -> int:
            if not node:
                return 0
            res = 1 if node.val >= max_val else 0  # @blank
            max_val = max(max_val, node.val)
            res += dfs(node.left, max_val)
            res += dfs(node.right, max_val)
            return res

        return dfs(root, root.val)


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


def brute_good(root):
    good = 0
    path = []

    def walk(node):
        nonlocal good
        if not node:
            return
        path.append(node.val)
        if node.val == max(path):
            good += 1
        walk(node.left)
        walk(node.right)
        path.pop()

    walk(root)
    return good


def test_good_nodes():
    s = Solution()
    assert s.goodNodes(build([4, 6, 2, 5, 7, 3, 1])) == 3
    assert s.goodNodes(build([-1, -5, 0, -1])) == 3


def test_single_ties_and_decreasing():
    s = Solution()
    assert s.goodNodes(TreeNode(-7)) == 1
    assert s.goodNodes(build([2, 2, 2, 2, None, 2])) == 5
    assert s.goodNodes(TreeNode(5, TreeNode(4, TreeNode(3, TreeNode(2))))) == 1
    assert s.goodNodes(TreeNode(1, None, TreeNode(2, None, TreeNode(3)))) == 3


def test_random_against_brute():
    rng = random.Random(1448)
    for _ in range(300):
        n = rng.randint(0, 14)
        rest = [None if rng.random() < 0.3 else rng.randint(-4, 4) for _ in range(n)]
        root = build([rng.randint(-4, 4)] + rest)
        assert Solution().goodNodes(root) == brute_good(root)
