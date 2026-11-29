# ---
# id: drill.trees
# title: Trees
# kind: drill
# topics: [tree, binary-tree, bst]
# patterns: [dfs, bfs, level-order, iterative-traversal, recursion]
# structures: [binary-tree, bst, deque, stack]
# difficulty: medium
# notes: Binary tree skeletons to write without thinking. Traversals, BFS, height,
#   path sum, BST walks and the level-order list form.
# items:
#   - id: build-by-hand
#     title: Build a small tree by hand
#     drill_type: write
#     difficulty: easy
#     prompt: Build this tree as `root` with `TreeNode`. 1 at the top, 2 as its left
#       child, 3 as its right child, and 4 as the left child of 2.
#     check: shape(root) == (1, (2, (4, None, None), None), (3, None, None))
#     notes: "`TreeNode(val, left, right)` nests, so a small tree fits in one
#       expression; missing children default to None."
#     tags: [build]
#   - id: preorder-recursive
#     title: Preorder, recursive (returning lists)
#     drill_type: write
#     difficulty: easy
#     prompt: Write `preorder(node)` returning the values in node, left, right order,
#       recursively, by joining the lists of the two subtrees.
#     check: preorder(root) == [1, 2, 4, 5, 3] and preorder(None) == [] and
#       preorder(build([1, None, 2, 3])) == [1, 2, 3]
#     notes: An empty subtree gives an empty list. Each `+` copies, so a skewed tree
#       costs O(n^2); one shared `res` is O(n).
#     tags: [traversal]
#   - id: inorder-recursive
#     title: Inorder, recursive (accumulating into res)
#     drill_type: write
#     difficulty: easy
#     prompt: Write `inorder(root)` returning the values in left, node, right order,
#       with an inner recursive `dfs(node)` that appends to a list `res`.
#     check: inorder(root) == [4, 2, 5, 1, 3] and inorder(None) == [] and
#       inorder(build([2, 1, 3])) == [1, 2, 3]
#     notes: One shared `res` keeps it O(n). On a BST, inorder visits the values in
#       sorted order.
#     tags: [traversal]
#   - id: postorder-recursive
#     title: Postorder, recursive
#     drill_type: write
#     difficulty: easy
#     prompt: Write `postorder(node)` returning the values in left, right, node order,
#       recursively.
#     check: postorder(root) == [4, 5, 2, 3, 1] and postorder(None) == [] and
#       postorder(build([2, 1, 3])) == [1, 3, 2]
#     notes: The node comes after both subtrees, the order for anything that needs
#       its children's answers first (height, freeing a tree).
#     tags: [traversal]
#   - id: preorder-iterative
#     title: Preorder, iterative with a stack
#     drill_type: translate
#     difficulty: medium
#     prompt: |-
#       Rewrite `preorder` iteratively with an explicit stack.
#       ```python
#       def preorder(node):
#           if not node:
#               return []
#           return [node.val] + preorder(node.left) + preorder(node.right)
#       ```
#     check: preorder(root) == [1, 2, 4, 5, 3] and preorder(None) == [] and
#       preorder(build([1, None, 2, 3])) == [1, 2, 3]
#     notes: Push the right child before the left so the left one is popped first.
#       O(n) time, O(h) stack.
#     tags: [traversal]
#   - id: inorder-iterative
#     title: Inorder, iterative with a stack
#     drill_type: translate
#     difficulty: hard
#     prompt: |-
#       Rewrite `inorder` iteratively with a stack and a `cur` pointer.
#       ```python
#       def inorder(node):
#           if not node:
#               return []
#           return inorder(node.left) + [node.val] + inorder(node.right)
#       ```
#     check: inorder(root) == [4, 2, 5, 1, 3] and inorder(None) == [] and
#       inorder(build([1, None, 2, 3])) == [1, 3, 2]
#     notes: Push the whole left spine, pop and visit one node, then move to its right
#       child. Loop while `cur or stack`.
#     tags: [traversal]
#   - id: bfs-order
#     title: Level order with a deque (flat)
#     drill_type: write
#     difficulty: medium
#     prompt: Write `bfs_order(root)` returning all values in breadth-first order as
#       one flat list, using a `deque`.
#     check: bfs_order(root) == [1, 2, 3, 4, 5] and bfs_order(None) == [] and
#       bfs_order(build([1, None, 2, 3])) == [1, 2, 3] and
#       bfs_order(build([1, 2, 3, None, 4, 5])) == [1, 2, 3, 4, 5]
#     notes: "`popleft()` makes the deque a FIFO queue in O(1); `list.pop(0)` would
#       be O(n) per step."
#     tags: [bfs]
#   - id: level-by-level
#     title: Level order, one list per level
#     drill_type: write
#     difficulty: medium
#     prompt: Write `level_order(root)` returning one list of values per depth, by
#       draining exactly one level of a `deque` per pass with `for _ in
#       range(len(q))`.
#     check: level_order(root) == [[1], [2, 3], [4, 5]] and level_order(None) == []
#       and level_order(build([1, None, 2, 3])) == [[1], [2], [3]]
#     notes: "`range(len(q))` is fixed when the loop starts, so children added during
#       the pass wait for the next level."
#     tags: [bfs]
#   - id: height
#     title: Height (max depth)
#     drill_type: write
#     difficulty: easy
#     prompt: Write `height(node)` returning the number of nodes on the longest path
#       from `node` down to a leaf (0 for an empty tree), recursively.
#     check: height(root) == 3 and height(None) == 0 and height(TreeNode(7)) == 1 and
#       height(build([1, 2, None, 3, None, 4])) == 4
#     notes: One plus the deeper subtree. O(n) time, O(h) recursion depth.
#     tags: [dfs]
#   - id: count-nodes
#     title: Count the nodes
#     drill_type: write
#     difficulty: easy
#     prompt: Write `count_nodes(node)` returning how many nodes the tree has,
#       recursively.
#     check: count_nodes(root) == 5 and count_nodes(None) == 0 and
#       count_nodes(build([1, None, 2, 3])) == 3
#     notes: Same shape as height with `+` instead of `max`. Every node counts itself
#       once.
#     tags: [dfs]
#   - id: path-sum
#     title: Root-to-leaf path sum
#     drill_type: write
#     difficulty: medium
#     prompt: Write `has_path_sum(node, target)` returning True when some path from
#       `node` down to a leaf adds up to `target`.
#     check: "[has_path_sum(root, t) for t in (7, 8, 4, 1, 3, 0)] == [True, True,
#       True, False, False, False] and has_path_sum(None, 0) is False and
#       has_path_sum(TreeNode(-2, None, TreeNode(-3)), -5) is True"
#     notes: The path must end at a leaf. Testing `target == 0` at an empty child
#       would also accept a node that has only one child.
#     tags: [dfs]
#   - id: min-depth
#     title: Min depth (a missing child is not a leaf)
#     drill_type: fix
#     difficulty: hard
#     prompt: |-
#       `min_depth` should count the nodes on the shortest path down to a leaf,
#       but it returns 1 for a root whose only child is on the right. Fix it.
#       ```python
#       def min_depth(node):
#           if not node:
#               return 0
#           return 1 + min(min_depth(node.left), min_depth(node.right))
#       ```
#     check: min_depth(build([1, None, 2, 3])) == 3 and min_depth(root) == 2 and
#       min_depth(None) == 0 and min_depth(TreeNode(9)) == 1 and
#       min_depth(build([1, 2, 3, 4])) == 2
#     notes: An empty child has depth 0, so min() picks it. Recurse only into the
#       child that exists.
#     tags: [dfs, none-check]
#   - id: node-truthiness
#     title: Testing a node versus its value
#     drill_type: predict
#     difficulty: easy
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       node = TreeNode(0)
#       [bool(node), bool(node.val), node.left is None]
#       ```
#     expect: "[True, False, True]"
#     notes: A node object is always truthy but a value of 0 is not. Test presence
#       with `if node` or `node is None`, never `if node.val`.
#     tags: [none-check]
#   - id: bst-search
#     title: Search a BST iteratively
#     drill_type: write
#     difficulty: easy
#     prompt: Write `search(node, target)` returning the node that holds `target` in
#       a binary search tree, or None, iteratively by stepping left or right.
#     check: search(root, 3) is root.left.right and search(root, 6) is root.right and
#       search(root, 4) is root and search(root, 5) is None and search(None, 1) is None
#     notes: Each step discards a whole subtree, so it is O(h) time and O(1) space.
#     tags: [bst]
#   - id: bst-insert
#     title: Insert into a BST recursively
#     drill_type: write
#     difficulty: medium
#     prompt: Write `insert(node, val)` that adds `val` (not yet in the tree) to a
#       binary search tree recursively and returns the root.
#     check: insert(root, 5) is root and insert(root, 3) is root and insert(root, 1)
#       is root and shape(root) == (4, (2, (1, None, None), (3, None, None)), (6, (5,
#       None, None), None)) and shape(insert(None, 7)) == (7, None, None)
#     notes: Assigning the result back (`node.left = insert(...)`) is what links the
#       new leaf in; the empty spot returns the new node.
#     tags: [bst]
#   - id: tree-to-list
#     title: Serialise to a level-order list
#     drill_type: write
#     difficulty: hard
#     prompt: Write `tree_to_list(root)` returning the level-order values with None
#       for every missing child and the trailing Nones removed (LeetCode's list form).
#     check: tree_to_list(root) == [1, 2, 3, None, 4] and tree_to_list(None) == [] and
#       tree_to_list(TreeNode(0)) == [0] and
#       tree_to_list(build([5, None, 6, 7])) == [5, None, 6, 7]
#     notes: Queue the None children too so every gap keeps its place, then pop the
#       trailing Nones. O(n).
#     tags: [bfs, serialization]
# ---
from collections import deque


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def build(vals):
    if not vals or vals[0] is None:
        return None
    root = TreeNode(vals[0])
    q = deque([root])
    i = 1
    while q and i < len(vals):
        node = q.popleft()
        if vals[i] is not None:
            node.left = TreeNode(vals[i])
            q.append(node.left)
        i += 1
        if i < len(vals) and vals[i] is not None:
            node.right = TreeNode(vals[i])
            q.append(node.right)
        i += 1
    return root


def shape(node):
    if not node:
        return None
    return (node.val, shape(node.left), shape(node.right))


# @item build-by-hand
root = TreeNode(1, TreeNode(2, TreeNode(4)), TreeNode(3))
# @alt
root = TreeNode(1)
root.left = TreeNode(2)
root.right = TreeNode(3)
root.left.left = TreeNode(4)


# @item preorder-recursive
# @setup
root = TreeNode(1, TreeNode(2, TreeNode(4), TreeNode(5)), TreeNode(3))


# @answer
def preorder(node):
    if not node:
        return []
    return [node.val] + preorder(node.left) + preorder(node.right)


# @item inorder-recursive
# @setup
root = TreeNode(1, TreeNode(2, TreeNode(4), TreeNode(5)), TreeNode(3))


# @answer
def inorder(root):
    res = []

    def dfs(node):
        if not node:
            return
        dfs(node.left)
        res.append(node.val)
        dfs(node.right)

    dfs(root)
    return res


# @item postorder-recursive
# @setup
root = TreeNode(1, TreeNode(2, TreeNode(4), TreeNode(5)), TreeNode(3))


# @answer
def postorder(node):
    if not node:
        return []
    return postorder(node.left) + postorder(node.right) + [node.val]


# @alt
def postorder(root):
    res = []

    def dfs(node):
        if not node:
            return
        dfs(node.left)
        dfs(node.right)
        res.append(node.val)

    dfs(root)
    return res


# @item preorder-iterative
# @setup
root = TreeNode(1, TreeNode(2, TreeNode(4), TreeNode(5)), TreeNode(3))


# @answer
def preorder(root):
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


# @alt
def preorder(root):
    res = []
    stack = [root]
    while stack:
        node = stack.pop()
        if node:
            res.append(node.val)
            stack.append(node.right)
            stack.append(node.left)
    return res


# @item inorder-iterative
# @setup
root = TreeNode(1, TreeNode(2, TreeNode(4), TreeNode(5)), TreeNode(3))


# @answer
def inorder(root):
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


# @item bfs-order
# @setup
root = TreeNode(1, TreeNode(2, TreeNode(4), TreeNode(5)), TreeNode(3))


# @answer
def bfs_order(root):
    if not root:
        return []
    res = []
    q = deque([root])
    while q:
        node = q.popleft()
        res.append(node.val)
        if node.left:
            q.append(node.left)
        if node.right:
            q.append(node.right)
    return res


# @alt
def bfs_order(root):
    res = []
    q = deque([root])
    while q:
        node = q.popleft()
        if node:
            res.append(node.val)
            q.append(node.left)
            q.append(node.right)
    return res


# @item level-by-level
# @setup
root = TreeNode(1, TreeNode(2, TreeNode(4), TreeNode(5)), TreeNode(3))


# @answer
def level_order(root):
    if not root:
        return []
    res = []
    q = deque([root])
    while q:
        level = []
        for _ in range(len(q)):
            node = q.popleft()
            level.append(node.val)
            if node.left:
                q.append(node.left)
            if node.right:
                q.append(node.right)
        res.append(level)
    return res


# @item height
# @setup
root = TreeNode(1, TreeNode(2, TreeNode(4), TreeNode(5)), TreeNode(3))


# @answer
def height(node):
    if not node:
        return 0
    return 1 + max(height(node.left), height(node.right))


# @item count-nodes
# @setup
root = TreeNode(1, TreeNode(2, TreeNode(4), TreeNode(5)), TreeNode(3))


# @answer
def count_nodes(node):
    if not node:
        return 0
    return 1 + count_nodes(node.left) + count_nodes(node.right)


# @item path-sum
# @setup
root = TreeNode(1, TreeNode(2, TreeNode(4), TreeNode(5)), TreeNode(3))


# @answer
def has_path_sum(node, target):
    if not node:
        return False
    if not node.left and not node.right:
        return node.val == target
    target -= node.val
    return has_path_sum(node.left, target) or has_path_sum(node.right, target)


# @alt
def has_path_sum(node, target):
    if not node:
        return False
    target -= node.val
    if not node.left and not node.right:
        return target == 0
    return has_path_sum(node.left, target) or has_path_sum(node.right, target)


# @item min-depth
# @setup
root = TreeNode(1, TreeNode(2, TreeNode(4), TreeNode(5)), TreeNode(3))


# @answer
def min_depth(node):
    if not node:
        return 0
    if not node.left:
        return 1 + min_depth(node.right)
    if not node.right:
        return 1 + min_depth(node.left)
    return 1 + min(min_depth(node.left), min_depth(node.right))


# @item node-truthiness
[True, False, True]


# @item bst-search
# @setup
root = TreeNode(4, TreeNode(2, TreeNode(1), TreeNode(3)), TreeNode(6))


# @answer
def search(node, target):
    while node and node.val != target:
        node = node.left if target < node.val else node.right
    return node


# @alt
def search(node, target):
    while node and node.val != target:
        if target < node.val:
            node = node.left
        else:
            node = node.right
    return node


# @item bst-insert
# @setup
root = TreeNode(4, TreeNode(2), TreeNode(6))


# @answer
def insert(node, val):
    if not node:
        return TreeNode(val)
    if val < node.val:
        node.left = insert(node.left, val)
    else:
        node.right = insert(node.right, val)
    return node


# @item tree-to-list
# @setup
root = TreeNode(1, TreeNode(2, None, TreeNode(4)), TreeNode(3))


# @answer
def tree_to_list(root):
    res = []
    q = deque([root])
    while q:
        node = q.popleft()
        if node:
            res.append(node.val)
            q.append(node.left)
            q.append(node.right)
        else:
            res.append(None)
    while res and res[-1] is None:
        res.pop()
    return res


# @tests
