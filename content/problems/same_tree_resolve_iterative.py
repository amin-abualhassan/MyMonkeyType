# ---
# id: lc.same-tree.resolve-iterative
# title: "Same Tree (re-solve: iterative with a stack of pairs)"
# kind: problem
# topics: [binary-tree, tree, stack]
# patterns: [dfs, iterative-traversal]
# structures: [binary-tree, stack]
# difficulty: easy
# sources: [neetcode-150, blind-75]
# leetcode: {id: 100, slug: same-tree}
# complexity: {time: "O(n)", space: "O(h)"}
# variant_of: lc.same-tree
# drill_type: resolve
# recall: true
# requires: [While, pop]
# prompt: Re-solve Same Tree from a blank editor, in this style - a stack of (a, b)
#   node pairs starting with (p, q). Skip a pair of two Nones; return False when only
#   one is None or the values differ; else push the left pair and the right pair.
# notes: The same three checks as the recursive version, with an explicit stack in
#   place of the call stack, so no recursion limit. q is a parameter here, which is why
#   the pairs go on a stack rather than a queue named q.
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
        stack = [(p, q)]
        while stack:
            a, b = stack.pop()
            if not a and not b:
                continue
            if not a or not b or a.val != b.val:
                return False
            stack.append((a.left, b.left))
            stack.append((a.right, b.right))
        return True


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
    assert s.isSameTree(TreeNode(0), None) is False
    assert s.isSameTree(TreeNode(-3), TreeNode(-3)) is True


def test_shape_and_values():
    s = Solution()
    assert s.isSameTree(build([1, 2, 3, None, 4]), build([1, 2, 3, None, 4])) is True
    assert s.isSameTree(build([1, 2, 3, None, 4]), build([1, 2, 3, 4])) is False
    assert s.isSameTree(build([1, 2, 3]), build([1, 3, 2])) is False


def test_deep_chains():
    a = b = None
    for v in range(1500):
        a = TreeNode(v, a)
        b = TreeNode(v, b)
    assert Solution().isSameTree(a, b) is True
    b.left.val = -1
    assert Solution().isSameTree(a, b) is False


def test_random_against_brute():
    rng = random.Random(1002)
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
