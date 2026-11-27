# ---
# id: lc.subtree-of-another-tree
# title: Subtree of Another Tree
# kind: problem
# topics: [binary-tree, tree, recursion]
# patterns: [dfs, recursion]
# structures: [binary-tree]
# difficulty: easy
# sources: [neetcode-150, blind-75]
# leetcode: {id: 572, slug: subtree-of-another-tree}
# complexity: {time: "O(m * n)", space: "O(h)"}
# prompt: Two binary trees, root and subRoot. Does root contain a node whose whole
#   subtree, down to every leaf, is identical in shape and values to subRoot?
# notes: Run a same-tree check at every node of root. A match must cover all of that
#   node's descendants, so a subtree that only starts like subRoot is not enough.
# related: [lc.same-tree]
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
    def isSubtree(self, root: Optional[TreeNode], subRoot: Optional[TreeNode]) -> bool:
        # @prefill-end
        # @type-start
        def same(p: Optional[TreeNode], q: Optional[TreeNode]) -> bool:
            if not p and not q:
                return True
            if not p or not q or p.val != q.val:
                return False
            return same(p.left, q.left) and same(p.right, q.right)

        if not subRoot:
            return True
        if not root:
            return False
        if same(root, subRoot):  # @blank
            return True
        return self.isSubtree(root.left, subRoot) or self.isSubtree(root.right, subRoot)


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


def from_shape(t):
    if t is None:
        return None
    return TreeNode(t[0], from_shape(t[1]), from_shape(t[2]))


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


def test_subtree():
    s = Solution()
    root = build([7, 2, 9, 1, 3, None, None, None, None, None, 8])
    assert s.isSubtree(root, TreeNode(3, None, TreeNode(8))) is True
    assert s.isSubtree(root, TreeNode(9)) is True
    assert s.isSubtree(root, root) is True


def test_partial_match_is_not_enough():
    s = Solution()
    root = build([7, 2, 9, 1, 3, None, None, None, None, None, 8])
    assert s.isSubtree(root, TreeNode(2, TreeNode(1), TreeNode(3))) is False
    assert s.isSubtree(TreeNode(4, TreeNode(5)), TreeNode(4)) is False
    assert s.isSubtree(TreeNode(4, TreeNode(5)), TreeNode(5)) is True


def test_duplicates_and_empty():
    s = Solution()
    chain = TreeNode(1, TreeNode(1, TreeNode(1, TreeNode(1))))
    assert s.isSubtree(chain, TreeNode(1, TreeNode(1))) is True
    assert s.isSubtree(chain, TreeNode(1, None, TreeNode(1))) is False
    assert s.isSubtree(None, TreeNode(1)) is False


def test_random_against_brute():
    rng = random.Random(572)
    found = 0
    for _ in range(400):
        n = rng.randint(0, 12)
        values = [None if rng.random() < 0.25 else rng.randint(0, 1) for _ in range(n)]
        root = build(values)
        if root and rng.random() < 0.6:
            sub = from_shape(shape(rng.choice(nodes_of(root))))
            node = rng.choice(nodes_of(sub))
            if rng.random() < 0.5 and not node.left:
                node.left = TreeNode(rng.randint(0, 1))
        else:
            rest = [rng.choice([None, 0, 1]) for _ in range(rng.randint(0, 3))]
            sub = build([rng.randint(0, 1)] + rest)
        expected = brute_subtree(root, sub)
        found += expected
        assert Solution().isSubtree(root, sub) is expected
    assert 50 < found < 350
