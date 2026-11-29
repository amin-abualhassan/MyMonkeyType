# Python Syntax Drills (LeetCode "need now")

## How to use (10–15 min a day)
1. Open a Python REPL (`python` in a terminal) or a blank file. **No cheat sheet, no autocomplete, no copy-paste.**
2. Do one set. Type each answer from memory, run it, and compare with the expected output (after →).
3. Wrong, stuck for more than 30 s, or peeked? Mark it ✗. Next session, redo your ✗ drills first.
4. A set is done when you get it all right on two different days. Then move on, and every few days do a mixed review of old sets.
5. Then solve 1–2 Easy problems. Anything you had to look up goes in **My misses** and becomes a drill.

---

## Set 1 — Strings
Setup: `s = "Hello, World"`
1. Reverse `s`. → `'dlroW ,olleH'`
2. Lowercase `s` and keep only letters/digits, as one string. → `'helloworld'`
3. Reverse the word order of `"the sky is blue"`. → `'blue is sky the'`
4. Check if `t = "racecar"` is a palindrome in one expression. → `True`
5. Turn each letter of `"abc"` into its 0–25 index, as a list. → `[0, 1, 2]`
6. Turn index `3` back into a letter. → `'d'`
7. Build a 26-slot count list for `"aab"`. → `count[0] == 2`, `count[1] == 1`
8. Sort the letters of `"dcba"`, as a string. → `'abcd'`
9. Join `nums = [1, 2, 3]` into one string with commas. → `'1,2,3'`
10. First 3 chars and last 2 chars of `"leetcode"`. → `'lee'`, `'de'`

## Set 2 — Lists & grids
Setup: `nums = [3, 1, 4, 1, 5]`
1. Last element. → `5`
2. Sorted copy, descending, without changing `nums`. → `[5, 4, 3, 1, 1]`
3. Add `9` to the end, then remove and return it. → `9`
4. Reversed copy. → `[5, 1, 4, 1, 3]`
5. Insert `0` at the front. → `[0, 3, 1, 4, 1, 5]`
6. A list of five zeros. → `[0, 0, 0, 0, 0]`
7. 3×4 grid of zeros; set row 1, col 2 to `7`. → only the middle row changes
8. Number of rows and columns of that grid. → `3`, `4`
9. Swap the first and last elements of `nums` in one line. → `[5, 1, 4, 1, 3]`
10. Stack: push 1, push 2, peek, pop twice, check it's empty. → `2`, then `True`

## Set 3 — Dicts, sets, tuples
Setup: `words = ["a", "b", "a", "c", "a"]`
1. Count `words` into a plain dict using `.get`. → `{'a': 3, 'b': 1, 'c': 1}`
2. The key with the largest count. → `'a'`
3. Group `["eat", "tea", "tan"]` by sorted letters using `setdefault`. → `{'aet': ['eat', 'tea'], 'ant': ['tan']}`
4. Map value → index for `[10, 20, 30]` in one line. → `{10: 0, 20: 1, 30: 2}`
5. Print every pair of your count dict as `key: value`.
6. Remove key `'b'` safely, so it also works if it's missing.
7. Does `[1, 2, 3, 1]` contain duplicates? One expression. → `True`
8. Elements in both `[1, 2, 3]` and `[2, 3, 4]`. → `{2, 3}`
9. Elements in the first but not the second. → `{1}`
10. Use the list `[1, 2]` as a dict key (fix the error).

## Set 4 — collections & loops
1. Counter of `"banana"`; then the count of `'z'`. → `0`
2. Top 2 most common letters of `"banana"`. → `[('a', 3), ('n', 2)]`
3. Group `["cat", "dog", "mouse"]` by length with `defaultdict`. → `{3: ['cat', 'dog'], 5: ['mouse']}`
4. Queue holding 1, 2, 3; dequeue one item in O(1). → `1`
5. Loop printing 4, 3, 2, 1, 0 with `range`.
6. Loop over `["x", "y"]` getting index and value together. → `(0, 'x')`, `(1, 'y')`
7. Pair `"abc"` with `[1, 2, 3]`. → `[('a', 1), ('b', 2), ('c', 3)]`
8. Adjacent pairs of `[1, 2, 3, 4]`. → `[(1, 2), (2, 3), (3, 4)]`
9. Every other number of `range(10)`, two different ways. → `[0, 2, 4, 6, 8]`
10. `t = "racecar"`: pointers at both ends, move inward while the chars match (2–3 lines). → `l == r == 3`

## Set 5 — Comprehensions, sorting, map/filter
1. Squares of `[1, 2, 3]`. → `[1, 4, 9]`
2. Even numbers from `range(10)`. → `[0, 2, 4, 6, 8]`
3. Set of first letters of `["apple", "avocado", "banana"]`. → `{'a', 'b'}`
4. Sort `[(1, 'b'), (2, 'a'), (3, 'c')]` by the letter. → `[(2, 'a'), (1, 'b'), (3, 'c')]`
5. Sort `[[3, 5], [1, 4], [1, 2]]` by start ascending, ties by end descending. → `[[1, 4], [1, 2], [3, 5]]`
6. Sort `["ccc", "a", "bb"]` by length. → `['a', 'bb', 'ccc']`
7. Keys of `{'a': 3, 'b': 1, 'c': 2}` sorted by value, largest first. → `['a', 'c', 'b']`
8. Convert `["1", "2", "3"]` to ints with `map`. → `[1, 2, 3]`
9. Drop empty strings from `["a", "", "b"]` with `filter`. → `['a', 'b']`
10. Are all values of `{'a': 0, 'b': 0}` zero? Is any of `[1, -2, 3]` negative? → `True`, `True`

## Set 6 — Conditions & numbers
1. `-7 // 2` vs truncating `-7 / 2` toward zero. → `-4`, `-3`
2. Last digit of `1234`, and `1234` without its last digit. → `4`, `123`
3. Ceiling of 7 / 2 using integer math only. → `4`
4. Running minimum over `[5, 3, 8]`, starting from "infinity". → `3`
5. `n = 7`: `'even'` or `'odd'` in one line. → `'odd'`
6. Top of `stack`, or `-1` if it's empty, in one line. → `-1` for `[]`
7. `stack = [1, 3, 5]`: pop while the top is greater than 2, safely. → `[1]`
8. Check whether `node` is `None` (the right way).
9. `5` in binary, and back to an int. → `'0b101'`, `5`
10. Which are falsy: `0`, `'0'`, `[]`, `[0]`, `None`, `' '`? → `0`, `[]`, `None`

## Set 7 — Classes & linked lists
1. Write the `ListNode` class from memory.
2. Build `1 → 2 → 3` in one line.
3. Walk the list and print each value. → `1 2 3`
4. Count the nodes. → `3`
5. Build `4 → 5 → 6` from a list using a dummy node; return the real head.
6. Class `Clicker`: `count` starts at 0; `inc()` adds 1 and returns it; `twice()` calls `inc()` twice. → `Clicker().twice() == 2`
7. Class `Stack` with `push`, `pop`, `top`, `empty`, storing items in a list.

---

## Re-solve from blank
Problems you've already solved, from a blank editor, in different styles. Same logic, new syntax: this builds fluency fastest.
- **Contains Duplicate:** (a) set + loop with early return, (b) one line with `len(set(...))`
- **Valid Anagram:** (a) two dicts with `.get`, (b) `Counter`, (c) one 26-slot list with +1/−1
- **Two Sum:** one pass with a dict and `enumerate`
- **Group Anagrams:** (a) sorted-string key + `defaultdict(list)`, (b) `tuple(count)` key

---

## My misses
_Add anything you had to look up while solving problems. Turn each one into a one-line drill._

-

---
---

## Answers

**Set 1**
1. `s[::-1]`
2. `''.join(c for c in s.lower() if c.isalnum())`
3. `' '.join("the sky is blue".split()[::-1])`
4. `t == t[::-1]`
5. `[ord(c) - ord('a') for c in "abc"]`
6. `chr(3 + ord('a'))`
7. `count = [0] * 26` then `for c in "aab": count[ord(c) - ord('a')] += 1`
8. `''.join(sorted("dcba"))`
9. `','.join(map(str, nums))`
10. `"leetcode"[:3]`, `"leetcode"[-2:]`

**Set 2**
1. `nums[-1]`
2. `sorted(nums, reverse=True)`
3. `nums.append(9)` then `nums.pop()`
4. `nums[::-1]`
5. `nums.insert(0, 0)`
6. `[0] * 5`
7. `grid = [[0] * 4 for _ in range(3)]` then `grid[1][2] = 7` (not `[[0] * 4] * 3`)
8. `len(grid)`, `len(grid[0])`
9. `nums[0], nums[-1] = nums[-1], nums[0]`
10. `st = []`, `st.append(1)`, `st.append(2)`, `st[-1]`, `st.pop()`, `st.pop()`, `not st`

**Set 3**
1. `d = {}` then `for w in words: d[w] = d.get(w, 0) + 1`
2. `max(d, key=d.get)`
3. `g = {}` then `for w in [...]: g.setdefault(''.join(sorted(w)), []).append(w)`
4. `{v: i for i, v in enumerate([10, 20, 30])}`
5. `for k, v in d.items(): print(f"{k}: {v}")`
6. `d.pop('b', None)`
7. `len(set(xs)) != len(xs)`
8. `{1, 2, 3} & {2, 3, 4}`
9. `{1, 2, 3} - {2, 3, 4}`
10. `d[tuple([1, 2])] = ...` (lists aren't hashable)

**Set 4**
1. `c = Counter("banana")`, `c['z']`
2. `c.most_common(2)`
3. `g = defaultdict(list)` then `for w in [...]: g[len(w)].append(w)`
4. `q = deque([1, 2, 3])`, `q.popleft()`
5. `for i in range(4, -1, -1): print(i)`
6. `for i, x in enumerate(["x", "y"]): ...`
7. `list(zip("abc", [1, 2, 3]))`
8. `list(zip(a, a[1:]))`
9. `list(range(0, 10, 2))` or `list(range(10))[::2]`
10.
```python
l, r = 0, len(t) - 1
while l < r and t[l] == t[r]:
    l += 1
    r -= 1
```

**Set 5**
1. `[x * x for x in [1, 2, 3]]`
2. `[x for x in range(10) if x % 2 == 0]`
3. `{w[0] for w in [...]}`
4. `sorted(pairs, key=lambda p: p[1])`
5. `sorted(iv, key=lambda x: (x[0], -x[1]))`
6. `sorted(words, key=len)`
7. `sorted(d, key=d.get, reverse=True)`
8. `list(map(int, ["1", "2", "3"]))`
9. `list(filter(None, ["a", "", "b"]))`
10. `all(v == 0 for v in d.values())`, `any(x < 0 for x in nums)`

**Set 6**
1. `-7 // 2`, `int(-7 / 2)`
2. `1234 % 10`, `1234 // 10`
3. `(7 + 2 - 1) // 2` (general: `(a + b - 1) // b`)
4. `m = float('inf')` then `for x in [...]: m = min(m, x)`
5. `'even' if n % 2 == 0 else 'odd'`
6. `stack[-1] if stack else -1`
7. `while stack and stack[-1] > 2: stack.pop()` (guard first)
8. `node is None`
9. `bin(5)`, `int('101', 2)`
10. `[v for v in vals if not v]`

**Set 7**
1.
```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next
```
2. `head = ListNode(1, ListNode(2, ListNode(3)))`
3. `cur = head` then `while cur: print(cur.val); cur = cur.next`
4. Same walk with `count += 1`
5.
```python
dummy = ListNode()
tail = dummy
for v in [4, 5, 6]:
    tail.next = ListNode(v)
    tail = tail.next
head = dummy.next
```
6.
```python
class Clicker:
    def __init__(self):
        self.count = 0
    def inc(self):
        self.count += 1
        return self.count
    def twice(self):
        self.inc()
        return self.inc()
```
7.
```python
class Stack:
    def __init__(self):
        self.items = []
    def push(self, x):
        self.items.append(x)
    def pop(self):
        return self.items.pop()
    def top(self):
        return self.items[-1]
    def empty(self):
        return not self.items
```
