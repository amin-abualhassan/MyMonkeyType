# ---
# id: algo.tree.iterative-traversals
# title: Iterative binary tree traversals (stack)
# kind: algorithm
# topics: [tree, binary-tree, stack]
# patterns: [iterative-traversal]
# structures: [binary-tree, stack]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(n)", space: "O(h)"}
# items:
#   - id: inorder
#     title: Inorder traversal (iterative)
#     prompt: Return the values of a binary tree in inorder (left, node, right)
#       without recursion.
#     notes: Push the whole left spine, pop one node, visit it, then move to its
#       right child. Loop while cur or stack.
#   - id: preorder
#     title: Preorder traversal (iterative)
#     prompt: Return the values of a binary tree in preorder (node, left, right)
#       without recursion.
#     notes: Pop, visit, then push the right child before the left so the left is
#       popped first.
#   - id: postorder
#     title: Postorder traversal (iterative, reversed preorder)
#     prompt: Return the values of a binary tree in postorder (left, right, node)
#       without recursion.
#     notes: Collect node, right, left (push left before right), then reverse the
#       result to get left, right, node.
# ---
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


# @item inorder
def inorder(root: TreeNode | None) -> list[int]:
    res = []
    stack = []
    cur = root
    while cur or stack:
        while cur:
            stack.append(cur)
            cur = cur.left
        cur = stack.pop()
        res.append(cur.val)
        cur = cur.right
    return res


# @item preorder
def preorder(root: TreeNode | None) -> list[int]:
    if not root:
        return []
    res = []
    stack = [root]
    while stack:
        node = stack.pop()
        res.append(node.val)
        if node.right:
            stack.append(node.right)
        if node.left:
            stack.append(node.left)
    return res


# @item postorder
def postorder(root: TreeNode | None) -> list[int]:
    if not root:
        return []
    res = []
    stack = [root]
    while stack:
        node = stack.pop()
        res.append(node.val)
        if node.left:
            stack.append(node.left)
        if node.right:
            stack.append(node.right)
    return res[::-1]


# @tests
def build(values):
    """Build a tree from a level-order list with None for missing children."""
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


def recursive(root, order):
    if not root:
        return []
    left, right = recursive(root.left, order), recursive(root.right, order)
    if order == "in":
        return left + [root.val] + right
    if order == "pre":
        return [root.val] + left + right
    return left + right + [root.val]


#        1
#       / \
#      2   3
#     / \   \
#    4   5   6
#       /
#      7
TREE = [1, 2, 3, 4, 5, None, 6, None, None, 7]


def test_inorder():
    assert inorder(build(TREE)) == [4, 2, 7, 5, 1, 3, 6]
    assert inorder(None) == []
    assert inorder(build([1])) == [1]


def test_preorder():
    assert preorder(build(TREE)) == [1, 2, 4, 5, 7, 3, 6]
    assert preorder(None) == []
    assert preorder(build([1, None, 2, None, 3])) == [1, 2, 3]


def test_postorder():
    assert postorder(build(TREE)) == [4, 7, 5, 2, 6, 3, 1]
    assert postorder(None) == []
    assert postorder(build([1, 2, None, 3])) == [3, 2, 1]


def test_match_recursive():
    for values in ([5, 3, 8, 1, 4, 7, 9, 0], [2, None, 4, 3], [1, 1, 1, None, 1]):
        root = build(values)
        assert inorder(root) == recursive(root, "in")
        assert preorder(root) == recursive(root, "pre")
        assert postorder(root) == recursive(root, "post")
