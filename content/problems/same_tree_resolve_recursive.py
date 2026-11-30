# ---
# id: lc.same-tree.resolve-recursive
# title: "Same Tree (re-solve: recursive)"
# kind: problem
# topics: [binary-tree, tree, recursion]
# patterns: [dfs, recursion]
# structures: [binary-tree]
# difficulty: easy
# sources: [neetcode-150, blind-75]
# leetcode: {id: 100, slug: same-tree}
# complexity: {time: "O(n)", space: "O(h)"}
# variant_of: lc.same-tree
# drill_type: resolve
# recall: true
# forbids: [While]
# prompt: Re-solve Same Tree from a blank editor, in this style - recursively. Two empty
#   trees match; one empty tree or different root values do not; otherwise both the
#   left pair and the right pair must match, checked by calling isSameTree.
# notes: The order of the checks matters - test "both empty" first, so the next line
#   can safely read p.val and q.val once neither is None. O(h) call stack.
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
        if not p or not q or p.val != q.val:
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


def shape(node):
    if not node:
        return None
    return (node.val, shape(node.left), shape(node.right))


def brute_same(p, q):
    return shape(p) == shape(q)


def test_edges():
    s = Solution()
    assert s.isSameTree(None, None) is True
    assert s.isSameTree(None, TreeNode(1)) is False
    assert s.isSameTree(TreeNode(1), TreeNode(1)) is True
    assert s.isSameTree(TreeNode(1), TreeNode(2)) is False


def test_deep_difference_and_shape():
    s = Solution()
    assert s.isSameTree(build([5, 4, 6, 3, 2, 1]), build([5, 4, 6, 3, 2, 1])) is True
    assert s.isSameTree(build([5, 4, 6, 3, 2, 1]), build([5, 4, 6, 3, 2, 0])) is False
    assert s.isSameTree(build([2, 2]), build([2, None, 2])) is False


def test_random_against_brute():
    rng = random.Random(1001)
    same = 0
    for _ in range(400):
        a = [None if rng.random() < 0.2 else rng.randint(0, 1) for _ in range(7)]
        b = list(a)
        if rng.random() < 0.5:
            b[rng.randrange(len(b))] = rng.choice([None, 0, 1])
        p, q = build(a), build(b)
        expected = brute_same(p, q)
        same += expected
        assert Solution().isSameTree(p, q) is expected
    assert 100 < same < 350
