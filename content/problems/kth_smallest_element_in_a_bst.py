# ---
# id: lc.kth-smallest-element-in-a-bst
# title: Kth Smallest Element in a BST
# kind: problem
# topics: [bst, binary-tree, tree, stack]
# patterns: [iterative-traversal, dfs]
# structures: [bst, stack]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 230, slug: kth-smallest-element-in-a-bst}
# complexity: {time: "O(h + k)", space: "O(h)"}
# prompt: Return the k-th smallest value stored in a binary search tree, counting from
#   k = 1. k is always between 1 and the number of nodes.
# notes: An inorder walk of a BST visits values in sorted order. Run it iteratively
#   with a stack and stop at the k-th pop instead of collecting every value.
# related: [algo.tree.iterative-traversals.inorder]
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
    def kthSmallest(self, root: Optional[TreeNode], k: int) -> int:
        # @prefill-end
        # @type-start
        stack = []
        cur = root
        while cur or stack:
            while cur:  # @blank
                stack.append(cur)
                cur = cur.left
            cur = stack.pop()
            k -= 1
            if k == 0:
                return cur.val
            cur = cur.right  # @blank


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


def brute_kth(root, k):
    vals = []
    stack = [root]
    while stack:
        node = stack.pop()
        if node:
            vals.append(node.val)
            stack.extend([node.left, node.right])
    return sorted(vals)[k - 1]


def test_kth():
    s = Solution()
    root = bst([50, 30, 70, 20, 40, 60, 80])
    assert s.kthSmallest(root, 1) == 20
    assert s.kthSmallest(root, 4) == 50
    assert s.kthSmallest(root, 5) == 60
    assert s.kthSmallest(root, 7) == 80


def test_single_and_skewed():
    s = Solution()
    assert s.kthSmallest(TreeNode(-3), 1) == -3
    left = bst([5, 4, 3, 2, 1])
    assert s.kthSmallest(left, 2) == 2
    assert s.kthSmallest(left, 5) == 5
    right = bst([-4, -2, 0, 2])
    assert s.kthSmallest(right, 3) == 0


def test_random_against_brute():
    rng = random.Random(230)
    for _ in range(300):
        values = rng.sample(range(-30, 31), rng.randint(1, 15))
        root = bst(values)
        k = rng.randint(1, len(values))
        assert Solution().kthSmallest(root, k) == brute_kth(root, k)
