# ---
# id: lc.lowest-common-ancestor-of-a-binary-tree
# title: Lowest Common Ancestor of a Binary Tree
# kind: problem
# topics: [binary-tree, tree, recursion]
# patterns: [dfs, recursion]
# structures: [binary-tree]
# difficulty: medium
# sources: [grind-75]
# leetcode: {id: 236, slug: lowest-common-ancestor-of-a-binary-tree}
# complexity: {time: "O(n)", space: "O(h)"}
# prompt: p and q are two nodes of an unordered binary tree. Find the deepest node that
#   has both of them in its subtree, where a node counts as part of its own subtree.
# notes: Return the node itself when it is p or q. If both subtrees report a hit, this
#   node is where p and q split; otherwise pass up whichever side found something.
# related: [lc.lowest-common-ancestor-of-a-binary-search-tree]
# ---
import random


class TreeNode:
    def __init__(self, x):
        self.val = x
        self.left = None
        self.right = None


# @prefill-start
class Solution:
    def lowestCommonAncestor(
        self, root: "TreeNode", p: "TreeNode", q: "TreeNode"
    ) -> "TreeNode":
        # @prefill-end
        # @type-start
        if not root or root is p or root is q:
            return root
        left = self.lowestCommonAncestor(root.left, p, q)
        right = self.lowestCommonAncestor(root.right, p, q)
        if left and right:  # @blank
            return root
        return left or right  # @blank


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


def nodes_of(root):
    out = []
    stack = [root] if root else []
    while stack:
        node = stack.pop()
        out.append(node)
        stack.extend(c for c in (node.left, node.right) if c)
    return out


def find(root, val):
    return next(node for node in nodes_of(root) if node.val == val)


def brute_lca(root, p, q):
    parent = {root: None}
    for node in nodes_of(root):
        for child in (node.left, node.right):
            if child:
                parent[child] = node
    ancestors = set()
    while p:
        ancestors.add(p)
        p = parent[p]
    while q not in ancestors:
        q = parent[q]
    return q


def test_lca():
    root = build([1, 2, 3, 4, 5, 6, 7, None, None, 8, 9])
    s = Solution()

    def lca(a, b):
        return s.lowestCommonAncestor(root, find(root, a), find(root, b)).val

    assert lca(8, 9) == 5
    assert lca(4, 9) == 2
    assert lca(8, 7) == 1
    assert lca(6, 7) == 3


def test_ancestor_of_itself():
    root = build([1, 2, 3, 4, 5, 6, 7, None, None, 8, 9])
    s = Solution()
    assert s.lowestCommonAncestor(root, find(root, 2), find(root, 8)).val == 2
    assert s.lowestCommonAncestor(root, find(root, 9), find(root, 1)).val == 1
    leaf = find(root, 6)
    assert s.lowestCommonAncestor(root, leaf, leaf) is leaf


def test_nodes_not_values():
    root = build([0, 0, 0, 0, None, None, 0])
    a = root.left.left
    b = root.right.right
    assert Solution().lowestCommonAncestor(root, a, b) is root
    assert Solution().lowestCommonAncestor(root, a, root.left) is root.left


def test_random_against_brute():
    rng = random.Random(236)
    for _ in range(300):
        n = rng.randint(0, 14)
        rest = [None if rng.random() < 0.25 else rng.randint(0, 3) for _ in range(n)]
        root = build([rng.randint(0, 3)] + rest)
        nodes = nodes_of(root)
        p, q = rng.choice(nodes), rng.choice(nodes)
        assert Solution().lowestCommonAncestor(root, p, q) is brute_lca(root, p, q)
