# ---
# id: lc.subtree-of-another-tree.resolve-serialize
# title: "Subtree of Another Tree (re-solve: serialize both trees and use in)"
# kind: problem
# topics: [binary-tree, tree, serialization, string-matching]
# patterns: [dfs]
# structures: [binary-tree, string]
# difficulty: easy
# sources: [neetcode-150, blind-75]
# leetcode: {id: 572, slug: subtree-of-another-tree}
# complexity: {time: "O(m * n) worst case for in", space: "O(m + n)"}
# variant_of: lc.subtree-of-another-tree
# drill_type: resolve
# recall: true
# requires: [join, In]
# prompt: Re-solve Subtree of Another Tree from a blank editor, in this style -
#   serialize both trees in preorder into lists of string tokens, with "," before
#   every value and ",#" for every missing child, then check that the joined subRoot
#   string is in the joined root string.
# notes: The null markers make the preorder string unique to the shape, and the comma
#   before each token stops "2" matching inside "12". Building is linear; `in` is fast
#   in practice (KMP on the strings would guarantee O(m + n)).
# ---
import random
from typing import List, Optional


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


# @prefill-start
class Solution:
    def isSubtree(self, root: Optional[TreeNode], subRoot: Optional[TreeNode]) -> bool:
        # @prefill-end
        # @type-start
        def serialize(node: Optional[TreeNode], out: List[str]) -> List[str]:
            if not node:
                out.append(",#")
                return out
            out.append(f",{node.val}")
            serialize(node.left, out)
            serialize(node.right, out)
            return out

        return "".join(serialize(subRoot, [])) in "".join(serialize(root, []))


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


def nodes_of(root):
    out = []
    stack = [root] if root else []
    while stack:
        node = stack.pop()
        out.append(node)
        stack.extend(c for c in (node.left, node.right) if c)
    return out


def brute_subtree(root, sub):
    target = shape(sub)
    return any(shape(node) == target for node in nodes_of(root))


def test_edges():
    s = Solution()
    assert s.isSubtree(None, TreeNode(4)) is False
    assert s.isSubtree(TreeNode(4), None) is True
    assert s.isSubtree(TreeNode(4), TreeNode(4)) is True


def test_separators_keep_numbers_apart():
    s = Solution()
    assert s.isSubtree(TreeNode(12), TreeNode(2)) is False
    assert s.isSubtree(TreeNode(12), TreeNode(1)) is False
    assert s.isSubtree(TreeNode(-2), TreeNode(2)) is False
    assert s.isSubtree(TreeNode(1, TreeNode(2)), TreeNode(12)) is False
    assert s.isSubtree(TreeNode(7, None, TreeNode(21)), TreeNode(21)) is True


def test_null_markers_keep_shapes_apart():
    s = Solution()
    assert s.isSubtree(TreeNode(2, TreeNode(3)), TreeNode(2)) is False
    assert s.isSubtree(TreeNode(5, TreeNode(2, None, TreeNode(3))), TreeNode(3)) is True
    assert s.isSubtree(build([1, 2, 3]), build([1, 2])) is False


def test_random_against_brute():
    rng = random.Random(5722)
    found = 0
    for _ in range(400):
        n = rng.randint(0, 12)
        pick = [None, 1, 2, 12, 21]
        values = [rng.choice(pick) for _ in range(n)]
        root = build(values)
        if root and rng.random() < 0.5:
            sub = rng.choice(nodes_of(root))
        else:
            sub = build([rng.choice(pick[1:])] + [rng.choice(pick) for _ in range(2)])
        expected = brute_subtree(root, sub)
        found += expected
        assert Solution().isSubtree(root, sub) is expected
    assert 50 < found < 350
