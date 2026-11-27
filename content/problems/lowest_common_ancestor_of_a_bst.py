# ---
# id: lc.lowest-common-ancestor-of-a-binary-search-tree
# title: Lowest Common Ancestor of a Binary Search Tree
# kind: problem
# topics: [bst, binary-tree, tree]
# patterns: [binary-search]
# structures: [bst, binary-tree]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 235, slug: lowest-common-ancestor-of-a-binary-search-tree}
# complexity: {time: "O(h)", space: "O(1)"}
# prompt: In a binary search tree with distinct values, find the deepest node that has
#   both nodes p and q in its subtree. A node counts as part of its own subtree.
# notes: Walk down from the root. Both values smaller means go left, both larger means
#   go right; the first node where they split (or that is p or q) is the answer.
# related: [lc.lowest-common-ancestor-of-a-binary-tree]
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
        cur = root
        while cur:
            if p.val < cur.val and q.val < cur.val:  # @blank
                cur = cur.left
            elif p.val > cur.val and q.val > cur.val:  # @blank
                cur = cur.right
            else:
                return cur


# @type-end


# @tests
def insert(root, val):
    if not root:
        return TreeNode(val)
    if val < root.val:
        root.left = insert(root.left, val)
    else:
        root.right = insert(root.right, val)
    return root


def bst(values):
    root = None
    for v in values:
        root = insert(root, v)
    return root


def find(root, val):
    while root.val != val:
        root = root.left if val < root.val else root.right
    return root


def nodes_of(root):
    out = []
    stack = [root] if root else []
    while stack:
        node = stack.pop()
        out.append(node)
        stack.extend(c for c in (node.left, node.right) if c)
    return out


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
    root = bst([20, 10, 30, 5, 15, 25, 35, 12, 17])
    s = Solution()

    def lca(a, b):
        return s.lowestCommonAncestor(root, find(root, a), find(root, b)).val

    assert lca(5, 17) == 10
    assert lca(12, 17) == 15
    assert lca(5, 35) == 20
    assert lca(35, 25) == 30


def test_ancestor_of_itself():
    root = bst([20, 10, 30, 5, 15, 25, 35, 12, 17])
    s = Solution()
    assert s.lowestCommonAncestor(root, find(root, 10), find(root, 12)).val == 10
    assert s.lowestCommonAncestor(root, find(root, 17), find(root, 20)).val == 20
    leaf = find(root, 25)
    assert s.lowestCommonAncestor(root, leaf, leaf) is leaf


def test_skewed_and_negative():
    s = Solution()
    chain = bst([-1, -2, -3, -4, -5])
    assert s.lowestCommonAncestor(chain, find(chain, -5), find(chain, -3)).val == -3
    chain = bst([1, 2, 3, 4])
    assert s.lowestCommonAncestor(chain, find(chain, 4), find(chain, 2)).val == 2


def test_random_against_brute():
    rng = random.Random(235)
    for _ in range(300):
        root = bst(rng.sample(range(-20, 21), rng.randint(1, 15)))
        nodes = nodes_of(root)
        p, q = rng.choice(nodes), rng.choice(nodes)
        assert Solution().lowestCommonAncestor(root, p, q) is brute_lca(root, p, q)
