# ---
# id: lc.diameter-of-binary-tree.resolve-tuples
# title: "Diameter of Binary Tree (re-solve: dfs returns height and diameter)"
# kind: problem
# topics: [binary-tree, tree, recursion]
# patterns: [dfs, tree-dp]
# structures: [binary-tree, tuple]
# difficulty: easy
# sources: [neetcode-150, grind-75]
# leetcode: {id: 543, slug: diameter-of-binary-tree}
# complexity: {time: "O(n)", space: "O(h)"}
# variant_of: lc.diameter-of-binary-tree
# drill_type: resolve
# recall: true
# requires: [Tuple]
# forbids: [Nonlocal]
# prompt: Re-solve Diameter of Binary Tree from a blank editor, in this style - no
#   nonlocal. A nested dfs returns a (height, best) tuple for each subtree, (0, 0) for
#   None; best is the larger of left + right and the two children's bests.
# notes: Each call hands both answers up, so nothing lives outside dfs and the function
#   stays pure. The price is unpacking two tuples per node and taking dfs(root)[1].
# ---
import random
from typing import Optional, Tuple


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


# @prefill-start
class Solution:
    def diameterOfBinaryTree(self, root: Optional[TreeNode]) -> int:
        # @prefill-end
        # @type-start
        def dfs(node: Optional[TreeNode]) -> Tuple[int, int]:
            if not node:
                return 0, 0
            left, left_best = dfs(node.left)
            right, right_best = dfs(node.right)
            return 1 + max(left, right), max(left + right, left_best, right_best)

        return dfs(root)[1]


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


def brute_height(node):
    if not node:
        return 0
    return 1 + max(brute_height(node.left), brute_height(node.right))


def brute_diameter(root):
    best = 0
    stack = [root] if root else []
    while stack:
        node = stack.pop()
        best = max(best, brute_height(node.left) + brute_height(node.right))
        stack.extend(c for c in (node.left, node.right) if c)
    return best


def test_edges():
    s = Solution()
    assert s.diameterOfBinaryTree(None) == 0
    assert s.diameterOfBinaryTree(TreeNode(5)) == 0
    assert s.diameterOfBinaryTree(TreeNode(5, None, TreeNode(6))) == 1


def test_best_path_below_the_root():
    left = TreeNode(
        2,
        TreeNode(3, TreeNode(4, TreeNode(5))),
        TreeNode(6, None, TreeNode(7)),
    )
    assert Solution().diameterOfBinaryTree(TreeNode(1, left)) == 5
    assert Solution().diameterOfBinaryTree(build([1, 2, None, 3, 4, 5, None, 6])) == 4


def test_random_against_brute():
    rng = random.Random(5432)
    for _ in range(300):
        n = rng.randint(0, 15)
        values = [None if rng.random() < 0.3 else rng.randint(0, 9) for _ in range(n)]
        root = build(values)
        assert Solution().diameterOfBinaryTree(root) == brute_diameter(root)
