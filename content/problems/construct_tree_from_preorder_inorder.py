# ---
# id: lc.construct-binary-tree-from-preorder-and-inorder-traversal
# title: Construct Binary Tree from Preorder and Inorder Traversal
# kind: problem
# topics: [binary-tree, tree, recursion, hashing]
# patterns: [divide-and-conquer, dfs, hashing]
# structures: [binary-tree, hashmap, iterator]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 105, slug: construct-binary-tree-from-preorder-and-inorder-traversal}
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: You get the preorder and the inorder visiting sequence of the same binary
#   tree, whose values are all distinct. Rebuild that tree and return its root.
# notes: The next preorder value is the root of the current range; its inorder index
#   splits the range into left and right parts. Build the left part first, since
#   preorder lists the whole left subtree before the right one.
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
    def buildTree(self, preorder: List[int], inorder: List[int]) -> Optional[TreeNode]:
        # @prefill-end
        # @type-start
        index = {val: i for i, val in enumerate(inorder)}
        pre = iter(preorder)

        def dfs(l: int, r: int) -> Optional[TreeNode]:
            if l > r:
                return None
            root = TreeNode(next(pre))
            mid = index[root.val]
            root.left = dfs(l, mid - 1)  # @blank
            root.right = dfs(mid + 1, r)  # @blank
            return root

        return dfs(0, len(inorder) - 1)


# @type-end


# @tests
def shape(node):
    if not node:
        return None
    return (node.val, shape(node.left), shape(node.right))


def walk_pre(node, out):
    if node:
        out.append(node.val)
        walk_pre(node.left, out)
        walk_pre(node.right, out)
    return out


def walk_in(node, out):
    if node:
        walk_in(node.left, out)
        out.append(node.val)
        walk_in(node.right, out)
    return out


def brute_build(preorder, inorder):
    if not preorder:
        return None
    root = TreeNode(preorder[0])
    mid = inorder.index(preorder[0])
    root.left = brute_build(preorder[1 : mid + 1], inorder[:mid])
    root.right = brute_build(preorder[mid + 1 :], inorder[mid + 1 :])
    return root


def random_tree(rng, n, vals):
    if n == 0:
        return None
    left = rng.randint(0, n - 1)
    node = TreeNode(next(vals))
    node.left = random_tree(rng, left, vals)
    node.right = random_tree(rng, n - 1 - left, vals)
    return node


def test_build():
    s = Solution()
    root = s.buildTree([0, -4, -7, -2, 9, 12], [-7, -4, -2, 0, 9, 12])
    assert shape(root) == (
        0,
        (-4, (-7, None, None), (-2, None, None)),
        (9, None, (12, None, None)),
    )


def test_skewed():
    s = Solution()
    left = s.buildTree([3, 2, 1], [1, 2, 3])
    assert shape(left) == (3, (2, (1, None, None), None), None)
    right = s.buildTree([1, 2, 3], [1, 2, 3])
    assert shape(right) == (1, None, (2, None, (3, None, None)))


def test_empty_and_single():
    s = Solution()
    assert s.buildTree([], []) is None
    assert shape(s.buildTree([5], [5])) == (5, None, None)


def test_random_against_brute():
    rng = random.Random(105)
    for _ in range(300):
        n = rng.randint(0, 14)
        original = random_tree(rng, n, iter(rng.sample(range(-50, 51), n)))
        preorder, inorder = walk_pre(original, []), walk_in(original, [])
        root = Solution().buildTree(preorder, inorder)
        assert shape(root) == shape(original)
        assert shape(root) == shape(brute_build(preorder, inorder))
