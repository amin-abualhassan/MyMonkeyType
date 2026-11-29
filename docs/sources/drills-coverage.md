# Drill sheet coverage

Where every item of the user's drill sheet (`docs/sources/python-syntax-drills.md`) lives in the drill library. Every seed item is tagged `seed` in its file; `tests/drills-coverage.test.ts` checks that each id below exists, is tagged `seed`, and that no other unit is.

Items are reproduced with the sheet's intent, setup values and expected results. Where a note says "as a function", the check needed more than one input to catch a real mistake (a one-input check passes `a // b + 1` for ceiling division), so the item asks for a small function and checks the sheet's values among others. Where the sheet asks two things or "two different ways", there is one item per question or way.

## Sets 1–7

| Sheet | Task | Unit id | Note |
|---|---|---|---|
| 1.1 | Reverse `s` | `drill.strings-basics.reverse` | |
| 1.2 | Lowercase, letters/digits only | `drill.strings-basics.lower-alnum` | |
| 1.3 | Reverse the word order | `drill.strings-basics.reverse-words` | |
| 1.4 | Palindrome in one expression | `drill.strings-patterns.palindrome-slice` | |
| 1.5 | Letters to 0–25 indices | `drill.strings-building.letter-indices` | |
| 1.6 | Index back to a letter | `drill.strings-basics.index-to-letter` | |
| 1.7 | 26-slot count list | `drill.strings-building.count-26` | |
| 1.8 | Sorted letters as a string | `drill.strings-basics.sorted-letters` | |
| 1.9 | Join numbers with commas | `drill.strings-basics.join-numbers` | |
| 1.10 | First 3 and last 2 chars | `drill.strings-basics.first-last-chars` | one tuple `('lee', 'de')` |
| 2.1 | Last element | `drill.lists-core.last-element` | |
| 2.2 | Sorted copy, descending | `drill.lists-core.sorted-desc-copy` | also checks `nums` unchanged |
| 2.3 | Append 9, pop it | `drill.lists-core.append-then-pop` | |
| 2.4 | Reversed copy | `drill.lists-core.reversed-copy` | |
| 2.5 | Insert 0 at the front | `drill.lists-core.insert-front` | |
| 2.6 | Five zeros | `drill.lists-core.five-zeros` | |
| 2.7 | 3×4 grid, set row 1 col 2 | `drill.grids.zero-grid-set` | |
| 2.8 | Rows and columns | `drill.grids.grid-dims` | |
| 2.9 | Swap first and last | `drill.lists-core.swap-first-last` | |
| 2.10 | Stack push/peek/pop/empty | `drill.stacks-queues.stack-basics` | pops into `a`, `b` so the check sees them |
| 3.1 | Count with `.get` | `drill.dicts.count-with-get` | |
| 3.2 | Key with the largest count | `drill.dicts.max-key` | |
| 3.3 | Group with `setdefault` | `drill.dicts.group-with-setdefault` | |
| 3.4 | Value → index in one line | `drill.dicts.value-to-index` | |
| 3.5 | Print `key: value` | `drill.dicts.print-pairs` | |
| 3.6 | Remove `'b'` safely | `drill.dicts.pop-safely` | loops over two dicts, one without `'b'`, so "also works if missing" is checked |
| 3.7 | Duplicates in one expression | `drill.sets-tuples.has-duplicates` | |
| 3.8 | Elements in both | `drill.sets-tuples.common-elements` | |
| 3.9 | In the first only | `drill.sets-tuples.only-in-first` | |
| 3.10 | A list as a dict key | `drill.sets-tuples.list-as-key` | fix |
| 4.1 | Counter, missing key | `drill.collections.counter-missing-key` | |
| 4.2 | Top 2 most common | `drill.collections.most-common` | |
| 4.3 | Group by length, `defaultdict` | `drill.collections.group-by-length` | |
| 4.4 | Queue, O(1) dequeue | `drill.collections.queue-popleft` | |
| 4.5 | Print 4..0 with `range` | `drill.loops.countdown` | |
| 4.6 | Index and value together | `drill.loops.enumerate-pairs` | |
| 4.7 | Pair two sequences | `drill.loops.zip-pairs` | |
| 4.8 | Adjacent pairs | `drill.loops.adjacent-pairs-zip` | |
| 4.9 | Every other number (way 1) | `drill.loops.every-other-step` | |
| 4.9 | Every other number (way 2) | `drill.loops.every-other-slice` | |
| 4.10 | Pointers inward | `drill.loops.two-pointers-inward` | |
| 5.1 | Squares | `drill.comprehensions.squares` | |
| 5.2 | Even numbers | `drill.comprehensions.evens` | |
| 5.3 | Set of first letters | `drill.comprehensions.first-letters` | |
| 5.4 | Sort by the letter | `drill.sorting.by-second-item` | |
| 5.5 | Start asc, end desc | `drill.sorting.start-asc-end-desc` | |
| 5.6 | Sort by length | `drill.sorting.by-length` | |
| 5.7 | Keys by value, largest first | `drill.sorting.keys-by-value-desc` | |
| 5.8 | Ints with `map` | `drill.comprehensions.map-int` | |
| 5.9 | Drop empty strings, `filter` | `drill.comprehensions.filter-empty` | |
| 5.10 | All values zero? | `drill.comprehensions.all-zero` | |
| 5.10 | Any negative? | `drill.comprehensions.any-negative` | |
| 6.1 | `-7 // 2` vs truncation | `drill.numbers.floor-vs-trunc` | both results as a tuple |
| 6.2 | Last digit, without last digit | `drill.numbers.last-digit` | |
| 6.3 | Ceiling of 7 / 2 | `drill.numbers.ceil-div` | as a function (`ceil_div(7, 2) == 4`) |
| 6.4 | Running minimum from infinity | `drill.conditions.running-min` | |
| 6.5 | `'even'` or `'odd'` | `drill.conditions.parity` | as a function (`parity(7) == 'odd'`) |
| 6.6 | Top or `-1` | `drill.conditions.peek` | as a function (`peek([]) == -1`) |
| 6.7 | Pop while top > 2 | `drill.conditions.pop-while` | as a function (`[1, 3, 5]` → `[1]`) |
| 6.8 | `node is None` | `drill.conditions.is-none` | a hidden class makes `== None` and `not node` fail |
| 6.9 | Binary and back | `drill.numbers.bin-and-back` | |
| 6.10 | Which are falsy | `drill.conditions.falsy-values` | |
| 7.1 | `ListNode` from memory | `drill.classes.list-node` | |
| 7.2 | `1 → 2 → 3` in one line | `drill.linked-lists.build-one-line` | |
| 7.3 | Walk and print | `drill.linked-lists.print-walk` | |
| 7.4 | Count the nodes | `drill.linked-lists.count-nodes` | |
| 7.5 | Build from a list, dummy node | `drill.linked-lists.build-dummy` | `cur` (house name); the sheet's `tail` is an accepted alternative |
| 7.6 | Class `Clicker` | `drill.classes.clicker` | |
| 7.7 | Class `Stack` | `drill.classes.stack-class` | |

## Re-solve from blank

The sheet's re-solve list became problem variants (`drill_type: resolve`, `recall: true`, each also passing its canonical problem's tests); 82 variants across 38 problems in all (`node tools/run_python.mjs tools/drills_report.py`).

| Sheet | Style | Unit id |
|---|---|---|
| Contains Duplicate (a) | set + loop with early return | `lc.contains-duplicate.resolve-set-loop` |
| Contains Duplicate (b) | one line with `len(set(...))` | `lc.contains-duplicate.resolve-one-line` |
| Valid Anagram (a) | two dicts with `.get` | `lc.valid-anagram.resolve-two-dicts` |
| Valid Anagram (b) | `Counter` | `lc.valid-anagram.resolve-counter` |
| Valid Anagram (c) | one 26-slot list, +1/−1 | `lc.valid-anagram.resolve-count-list` |
| Two Sum | one pass, dict + `enumerate` | `lc.two-sum.resolve-one-pass-dict` |
| Group Anagrams (a) | sorted key + `defaultdict(list)` | `lc.group-anagrams.resolve-sorted-key` |
| Group Anagrams (b) | `tuple(count)` key | `lc.group-anagrams.resolve-count-tuple` |

## My misses

The sheet's "My misses" section is the app's "note a miss" box (`content/_inbox/misses.md`); `/process-misses` in Claude Code turns each entry into drills in `content/drills/my-misses/`.
