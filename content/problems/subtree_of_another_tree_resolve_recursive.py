# ---
# id: lc.subtree-of-another-tree.resolve-recursive
# title: "Subtree of Another Tree (re-solve: recursive with a same-tree helper)"
# kind: problem
# topics: [binary-tree, tree, recursion]
# patterns: [dfs, recursion]
# structures: [binary-tree]
# difficulty: easy
# sources: [neetcode-150, blind-75]
# leetcode: {id: 572, slug: subtree-of-another-tree}
# complexity: {time: "O(m * n)", space: "O(h)"}
# variant_of: lc.subtree-of-another-tree
# drill_type: resolve
# recall: true
# forbids: [While, join]
# prompt: Re-solve Subtree of Another Tree from a blank editor, in this style - a nested
#   same(p, q) tree-equality helper, then recursion in isSubtree itself. An empty
#   subRoot is found everywhere, an empty root holds nothing, else try same at root and
#   recurse into both children.
# notes: Simple and O(h) extra space, but a same check can start at every node of root,
#   so the worst case is O(m * n). Order the two base cases with subRoot first.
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
        if same(root, subRoot):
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
    assert s.isSubtree(None, TreeNode(0)) is False
    assert s.isSubtree(TreeNode(0), None) is True
    assert s.isSubtree(TreeNode(0), TreeNode(0)) is True
    assert s.isSubtree(TreeNode(0), TreeNode(1)) is False


def test_whole_subtree_must_match():
    s = Solution()
    root = build([3, 4, 5, 1, 2])
    assert s.isSubtree(root, build([4, 1, 2])) is True
    assert s.isSubtree(root, build([4, 1])) is False
    root.left.right.left = TreeNode(0)
    assert s.isSubtree(root, build([4, 1, 2])) is False
    assert s.isSubtree(root, build([2, 0])) is True


def test_random_against_brute():
    rng = random.Random(5721)
    found = 0
    for _ in range(400):
        n = rng.randint(0, 12)
        values = [None if rng.random() < 0.25 else rng.randint(0, 1) for _ in range(n)]
        root = build(values)
        if root and rng.random() < 0.5:
            sub = build([rng.randint(0, 1), rng.choice([None, 0, 1])])
            sub = rng.choice([sub, rng.choice(nodes_of(root))])
        else:
            sub = build(
                [rng.randint(0, 1)] + [rng.choice([None, 0, 1]) for _ in range(2)]
            )
        expected = brute_subtree(root, sub)
        found += expected
        assert Solution().isSubtree(root, sub) is expected
    assert 50 < found < 350
