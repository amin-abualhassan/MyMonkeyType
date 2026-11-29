# ---
# id: drill.stacks-queues
# title: Stacks, queues, monotonic
# kind: drill
# topics: [stack, queue]
# patterns: [monotonic-stack, monotonic-deque]
# structures: [stack, deque, monotonic-stack, monotonic-deque]
# difficulty: medium
# notes: A list as a stack, a deque as a queue, guards before peeking, and the
#   monotonic stack and deque skeletons.
# items:
#   - id: stack-basics
#     title: Push, peek, pop, empty
#     drill_type: write
#     difficulty: easy
#     prompt: With a list `stack`, push 1 and 2, store the top in `top` without
#       removing it, pop twice into `a` and `b`, then check that it is empty.
#     expect: "True"
#     check: "top == 2 and a == 2 and b == 1"
#     tags: [seed]
#     notes: A list is a stack; append, pop and [-1] all work at the end in O(1), and an
#       empty list is falsy.
#   - id: peek-or-default
#     title: Top of each stack, or a default
#     drill_type: write
#     difficulty: easy
#     prompt: With a comprehension, build `tops` from the top of each stack in
#       `stacks`, using `-1` for an empty one.
#     check: "tops == [2, -1, 5] and stacks == [[1, 2], [], [5]]"
#     notes: Test the stack before indexing it; `st[-1]` on an empty list raises
#       IndexError.
#   - id: pop-while-guard
#     title: Pop while a condition holds
#     drill_type: fix
#     difficulty: medium
#     prompt: |-
#       This should pop every top item that is at least `x`, but it crashes once
#       the stack runs empty. Fix it.
#       ```python
#       while stack[-1] >= x:
#           stack.pop()
#       ```
#     check: "stack == [] and x == 3"
#     notes: Guard first; `and` stops before `stack[-1]` when the stack is empty.
#   - id: guard-short-circuit
#     title: What a guard returns
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       stack = []
#       stack and stack[-1] > 0
#       ```
#     expect: "[]"
#     notes: "`and` returns its first falsy operand (here the empty list itself) and
#       never evaluates `stack[-1]`."
#   - id: backspace-stack
#     title: Backspaces with a stack
#     drill_type: translate
#     difficulty: medium
#     prompt: |-
#       Rewrite this with a list `stack` (O(1) per character), then join it into
#       `res`. Each `#` deletes the previous character, if any.
#       ```python
#       res = ""
#       for ch in s:
#           if ch == "#":
#               res = res[:-1]
#           else:
#               res += ch
#       ```
#     check: "res == 'ac' and s == '#xy#z##ab#c'"
#     notes: "`res[:-1]` copies the string on every backspace; a list stack makes each
#       step O(1), but `pop()` needs a guard where slicing did not."
#   - id: next-greater
#     title: Next greater element
#     drill_type: write
#     difficulty: hard
#     prompt: Fill `res` with the next strictly greater value to the right of each item
#       of `nums` (or `-1`), using a stack of indices.
#     check: "res == [5, 2, 5, -1, 4, -1] and nums == [2, 1, 2, 5, 3, 4]"
#     notes: The stack keeps the indices still waiting for a greater value; each index
#       is pushed and popped once, O(n).
#   - id: previous-smaller
#     title: Previous smaller element
#     drill_type: write
#     difficulty: medium
#     prompt: For each item of `nums`, append to `res` the nearest earlier value that
#       is strictly smaller (or `-1`), keeping a stack of values.
#     check: "res == [-1, 3, -1, 3, -1] and nums == [3, 7, 3, 8, 2]"
#     notes: Pop every value that is not smaller than x; what is left on top is the
#       nearest smaller value to the left.
#   - id: monotonic-state
#     title: Monotonic stack after a pass
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       stack = []
#       for x in [2, 2, 1, 3, 1]:
#           while stack and stack[-1] < x:
#               stack.pop()
#           stack.append(x)
#       stack
#       ```
#     expect: "[3, 1]"
#     notes: Popping the smaller tops keeps the stack non-increasing; equal values stay
#       because the test is strict.
#   - id: sliding-window-max
#     title: Sliding-window maximum with a deque
#     drill_type: write
#     difficulty: hard
#     prompt: Append to `res` the maximum of every window of `k` items of `nums`, using
#       the deque `q` of indices whose values strictly decrease from front to back.
#     check: "res == [6, 4, 7, 7, 7] and list(q) == [4, 6] and nums == [6, 1, 4, 2, 7,
#       3, 3]"
#     notes: The front is always the window maximum; drop it once its index falls out
#       of the window. Each index enters and leaves once, O(n).
#   - id: brackets-match
#     title: Matching brackets with a dict
#     drill_type: write
#     difficulty: hard
#     prompt: Write `is_valid(s)` with a dict `pairs` from each closing bracket to its
#       opening one and a stack, returning whether every bracket in `s` is matched.
#     check: "is_valid('([]{})') and is_valid('') and not is_valid('(]') and not
#       is_valid('((') and not is_valid('())') and not is_valid('([)]')"
#     notes: A closer must match the top of the stack, and the stack must be empty at
#       the end; O(n).
#   - id: min-stack-push
#     title: Stack of (value, minimum so far)
#     drill_type: write
#     difficulty: medium
#     prompt: Push each value of `nums` onto `stack` as a pair `(value, minimum so
#       far)`, reading the minimum from the pair on top.
#     check: "stack == [(5, 5), (6, 5), (2, 2), (4, 2)]"
#     notes: Storing the minimum with each item keeps reading the current minimum O(1),
#       even after pops.
#   - id: deque-both-ends
#     title: Both ends of a deque
#     drill_type: write
#     difficulty: easy
#     prompt: Push `1` onto the front of `q` and `4` onto the back, then pop and return
#       the back item.
#     expect: "4"
#     check: "list(q) == [1, 2, 3]"
#     notes: A deque adds and removes at both ends in O(1); a list is O(n) at the
#       front.
#   - id: level-snapshot
#     title: One BFS level from a queue
#     drill_type: write
#     difficulty: medium
#     prompt: Move exactly the nodes now in `q` (one level) into the list `level`,
#       queueing each node's children as you go.
#     check: "level == [1, 2] and list(q) == [3, 4, 5]"
#     notes: "`range(len(q))` is computed once, so the children queued during the loop
#       wait for the next level."
# ---
from collections import deque

# @item stack-basics
stack = []
stack.append(1)
stack.append(2)
top = stack[-1]
a = stack.pop()
b = stack.pop()
not stack

# @item peek-or-default
# @setup
stacks = [[1, 2], [], [5]]
# @answer
tops = [st[-1] if st else -1 for st in stacks]

# @item pop-while-guard
# @setup
stack = [3, 6, 9]
x = 3
# @answer
while stack and stack[-1] >= x:
    stack.pop()

# @item guard-short-circuit
[]

# @item backspace-stack
# @setup
s = "#xy#z##ab#c"
# @answer
stack = []
for ch in s:
    if ch != "#":
        stack.append(ch)
    elif stack:
        stack.pop()
res = "".join(stack)
# @alt
stack = []
for ch in s:
    if ch == "#":
        if stack:
            stack.pop()
    else:
        stack.append(ch)
res = "".join(stack)

# @item next-greater
# @setup
nums = [2, 1, 2, 5, 3, 4]
# @answer
res = [-1] * len(nums)
stack = []
for i, x in enumerate(nums):
    while stack and nums[stack[-1]] < x:
        res[stack.pop()] = x
    stack.append(i)

# @item previous-smaller
# @setup
nums = [3, 7, 3, 8, 2]
res = []
stack = []
# @answer
for x in nums:
    while stack and stack[-1] >= x:
        stack.pop()
    res.append(stack[-1] if stack else -1)
    stack.append(x)

# @item monotonic-state
[3, 1]

# @item sliding-window-max
# @setup
nums = [6, 1, 4, 2, 7, 3, 3]
k = 3
q = deque()
res = []
# @answer
for i, x in enumerate(nums):
    while q and nums[q[-1]] <= x:
        q.pop()
    q.append(i)
    if q[0] <= i - k:
        q.popleft()
    if i >= k - 1:
        res.append(nums[q[0]])


# @item brackets-match
def is_valid(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in s:
        if ch not in pairs:
            stack.append(ch)
        elif not stack or stack.pop() != pairs[ch]:
            return False
    return not stack


# @item min-stack-push
# @setup
nums = [5, 6, 2, 4]
stack = []
# @answer
for x in nums:
    stack.append((x, min(x, stack[-1][1]) if stack else x))
# @alt
for x in nums:
    stack.append((x, min(x, stack[-1][1])) if stack else (x, x))

# @item deque-both-ends
# @setup
q = deque([2, 3])
# @answer
q.appendleft(1)
q.append(4)
q.pop()

# @item level-snapshot
# @setup
q = deque([1, 2])
children = {1: [3, 4], 2: [5]}
# @answer
level = []
for _ in range(len(q)):
    node = q.popleft()
    level.append(node)
    q.extend(children[node])

# @tests
