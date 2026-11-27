# Style guide for snippets

Every snippet is something you will type from memory many times, so the same idea must always look the same. Consistent names and shapes turn into muscle memory; inconsistent ones turn into hesitation. File format: `docs/CONTENT_FORMAT.md`.

## Names

| Thing | Name | Example |
|---|---|---|
| two pointers | `l`, `r` | `l, r = 0, len(nums) - 1` |
| binary search bounds | `lo`, `hi`, `mid` | `mid = (lo + hi) // 2` |
| result / answer | `res` | `res = []` … `return res` |
| visited set | `seen` | `seen = {start}` |
| BFS queue | `q` | `q = deque([start])` |
| heap | `heap` | `heapq.heappush(heap, (d, v))` |
| graph adjacency | `adj` | `adj = defaultdict(list)` |
| grid | `grid`, `rows`, `cols`, `r`, `c` | `rows, cols = len(grid), len(grid[0])` |
| grid directions | `dirs` | `dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]` |
| DP table | `dp` | `dp = [0] * (n + 1)` |
| memoised helper | `dfs` with `@cache` | `@cache\ndef dfs(i: int) -> int:` |
| counts | `count` (a `Counter` or dict) | `count = Counter(s)` |
| neighbours in loops | `nr`, `nc` / `nei` | `nr, nc = r + dr, c + dc` |
| linked-list nodes | `dummy`, `cur`, `prev`, `nxt` | `prev, cur = None, head` |

Grid neighbour loop, always written the same way:

```python
for dr, dc in dirs:
    nr, nc = r + dr, c + dc
    if 0 <= nr < rows and 0 <= nc < cols and (nr, nc) not in seen:
        ...
```

## Problems (LeetCode style)

Follow LeetCode's signature style, since that is what you will see in an interview:

```python
from typing import List, Optional


# @prefill-start
class Solution:
    def topKFrequent(self, nums: List[int], k: int) -> List[int]:
        # @prefill-end
        # @type-start
        count = Counter(nums)
        ...
```

- `class Solution:` with LeetCode's method name (camelCase as on LeetCode) and typing imports (`List`, `Optional`).
- The class line and the method signature are the **prefill**; the body is typed. Design problems (LRU Cache, Median Finder, …) prefill only the `class` line and type all methods.
- Helper classes LeetCode provides (`ListNode`, `TreeNode`) are defined **outside** the typed region (above the prefill), not typed.
- Inner helpers (`def dfs(...)`) live inside the method, as you would write them in an interview.

## Everything else

- Built-in generics: `list[int]`, `dict[str, int]`, `tuple[int, int]`, `X | None`.
- Functions, not classes, unless the thing is a data structure (`class UnionFind:`, `class Trie:`). Methods and functions use `snake_case`.
- Type hints on function signatures; not on local variables unless it helps (`self.stack: list[tuple[int, int]] = []`).

## Python habits

- Double quotes, f-strings.
- `float("inf")` and `-float("inf")`, never `math.inf` (one spelling to remember).
- `deque` for queues (`popleft()`), never `list.pop(0)`.
- `heapq` with tuples `(priority, tiebreak, item)` when items aren't comparable.
- `enumerate` over `range(len(...))` when you need the item too; `range(len(...))` when you only need indices.
- `defaultdict(list)` / `Counter` over manual `dict.get` bookkeeping, except in snippets that teach `get`/`setdefault`.
- Early returns for edge cases at the top: `if not nums: return 0`.
- No clever one-liners that are hard to recall; prefer the clear, standard form an interviewer expects.

## Comments and notes

- No comments inside the typed region; you would have to type them. The insight goes in `notes`, the task in `prompt`.
- The validator allows `# why: …` comments in rare cases where a line is genuinely puzzling without one.

## One canonical solution

- One canonical solution per problem (the one you want to be able to reproduce). Alternatives (brute force, another approach) are separate files with `variant_of: <main id>`.
- Keep solutions short enough to type in a few minutes; split long data structures into their essential methods.

## Prompts and originality

- `prompt` is a short task description **in our own words**: what goes in, what comes out, the key constraint. Never copy LeetCode or NeetCode text, examples or solution code.
- Test examples are our own; LeetCode's sample inputs are not reused verbatim.

## Phase 2 additions (P2-7)

- **Cross-checks:** where a brute force is easy (all pairs, all subsets of a small list, simulate step by step), a problem's tests compare the solution with it on 200+ seeded random inputs (`docs/CONTENT_FORMAT.md`). The brute force lives in the tests section, never in the typed region.
- **Authored blanks:** mark the lines worth recalling with `  # @blank`, or list key substrings in `blanks:`. Prefer the line that carries the idea (the recurrence, the window update, the comparison, the heap tuple) over boilerplate (`return res`).
- **Every problem has a prefill** (the `class Solution:` signature).
