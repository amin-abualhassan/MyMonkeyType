# ---
# id: lc.invert-binary-tree
# title: Invert Binary Tree
# kind: problem
# topics: [binary-tree, tree, recursion]
# patterns: [dfs, recursion]
# structures: [binary-tree]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 226, slug: invert-binary-tree}
# complexity: {time: "O(n)", space: "O(h)"}
# prompt: Turn a binary tree into its mirror image in place, so that at every node the
#   left and right children trade places, and return the root.
# notes: Swap the two child pointers, then recurse into both children; each subtree
#   is flipped on its own, so the order of the two calls does not matter.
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
    def invertTree(self, root: Optional[TreeNode]) -> Optional[TreeNode]:
        # @prefill-end
        # @type-start
        if not root:
            return None
        root.left, root.right = root.right, root.left  # @blank
        self.invertTree(root.left)
        self.invertTree(root.right)
        return root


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


def to_list(root):
    res = []
    q = [root]
    for node in q:
        res.append(node.val if node else None)
        if node:
            q.extend([node.left, node.right])
    while res and res[-1] is None:
        res.pop()
    return res


def paths(root, path="", out=None):
    out = {} if out is None else out
    if root:
        out[path] = root.val
        paths(root.left, path + "L", out)
        paths(root.right, path + "R", out)
    return out


def brute_mirror(root):
    flip = str.maketrans("LR", "RL")
    return {p.translate(flip): v for p, v in paths(root).items()}


def test_invert():
    root = build([5, 1, 9, -3, 2, 7, 12])
    assert to_list(Solution().invertTree(root)) == [5, 9, 1, 12, 7, 2, -3]
    root = build([5, 3, None, 1])
    assert to_list(Solution().invertTree(root)) == [5, None, 3, None, 1]


def test_empty_and_single():
    assert Solution().invertTree(None) is None
    node = TreeNode(8)
    assert Solution().invertTree(node) is node
    assert node.left is None and node.right is None


def test_twice_restores():
    values = [6, 6, 2, None, 0, -1]
    root = build(values)
    s = Solution()
    assert to_list(s.invertTree(s.invertTree(root))) == values


def test_random_against_brute():
    rng = random.Random(226)
    for _ in range(300):
        n = rng.randint(0, 12)
        values = [None if rng.random() < 0.25 else rng.randint(-9, 9) for _ in range(n)]
        root = build(values)
        expected = brute_mirror(root)
        res = Solution().invertTree(root)
        assert res is root
        assert paths(res) == expected
