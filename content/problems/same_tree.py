# ---
# id: lc.same-tree
# title: Same Tree
# kind: problem
# topics: [binary-tree, tree, recursion]
# patterns: [dfs, recursion]
# structures: [binary-tree]
# difficulty: easy
# sources: [neetcode-150, blind-75]
# leetcode: {id: 100, slug: same-tree}
# complexity: {time: "O(n)", space: "O(h)"}
# prompt: Check whether two binary trees p and q are identical, meaning they have the
#   same shape and equal values in every matching position.
# notes: Two empty trees match; exactly one empty tree, or different values at the
#   roots, do not; otherwise both pairs of subtrees must match.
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
    def isSameTree(self, p: Optional[TreeNode], q: Optional[TreeNode]) -> bool:
        # @prefill-end
        # @type-start
        if not p and not q:
            return True
        if not p or not q or p.val != q.val:  # @blank
            return False
        return self.isSameTree(p.left, q.left) and self.isSameTree(p.right, q.right)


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


def preorder(node, out):
    if not node:
        out.append("#")
        return out
    out.append(node.val)
    preorder(node.left, out)
    preorder(node.right, out)
    return out


def brute_same(p, q):
    return preorder(p, []) == preorder(q, [])


def test_same():
    s = Solution()
    assert s.isSameTree(build([3, -1, 5, 0]), build([3, -1, 5, 0])) is True
    assert s.isSameTree(build([3, -1, 5, 0]), build([3, -1, 5, 1])) is False
    assert s.isSameTree(build([3, -1, 5, 0]), build([3, -1, 5, None, 0])) is False


def test_shape_matters():
    s = Solution()
    left_child = TreeNode(4, TreeNode(-6))
    right_child = TreeNode(4, None, TreeNode(-6))
    assert s.isSameTree(left_child, right_child) is False
    assert s.isSameTree(TreeNode(7, TreeNode(7)), TreeNode(7, TreeNode(7))) is True


def test_empty_trees():
    s = Solution()
    assert s.isSameTree(None, None) is True
    assert s.isSameTree(TreeNode(0), None) is False
    assert s.isSameTree(None, TreeNode(0)) is False


def test_random_against_brute():
    rng = random.Random(100)
    same = 0
    for _ in range(400):
        n = rng.randint(0, 8)
        a = [None if rng.random() < 0.2 else rng.randint(0, 2) for _ in range(n)]
        b = list(a)
        if b and rng.random() < 0.6:
            b[rng.randrange(len(b))] = rng.choice([None, 0, 1, 2])
        p, q = build(a), build(b)
        expected = brute_same(p, q)
        same += expected
        assert Solution().isSameTree(p, q) is expected
    assert 50 < same < 350
