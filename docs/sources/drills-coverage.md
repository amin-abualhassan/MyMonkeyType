# Drill sheet coverage

Where every item of the user's drill sheet (`docs/sources/python-syntax-drills.md`) lives. The items were drills until the question track (S6) moved every drill into a concept file under `content/questions/python/`, keeping its id; the table names the question each became (`content/questions/_migration.yaml` maps the old drill ids). Every seed question is tagged `seed`; `tests/drills-coverage.test.ts` checks that each id below is a question tagged `seed` and that no other question is.

Items are reproduced with the sheet's intent, setup values and expected results. Where a note says "as a function", the check needed more than one input to catch a real mistake (a one-input check passes `a // b + 1` for ceiling division), so the item asks for a small function and checks the sheet's values among others. Where the sheet asks two things or "two different ways", there is one item per question or way.

## Sets 1–7

| Sheet | Task | Question id | Note |
|---|---|---|---|
| 1.1 | Reverse `s` | `py.strings-basics.slicing.reverse` | |
| 1.2 | Lowercase, letters/digits only | `py.strings-basics.char-classes.lower-alnum` | |
| 1.3 | Reverse the word order | `py.strings-basics.split-join.reverse-words` | |
| 1.4 | Palindrome in one expression | `py.strings-patterns.palindromes.palindrome-slice` | |
| 1.5 | Letters to 0–25 indices | `py.strings-building.letter-counts.letter-indices` | |
| 1.6 | Index back to a letter | `py.strings-basics.alphabet.index-to-letter` | |
| 1.7 | 26-slot count list | `py.strings-building.letter-counts.count-26` | |
| 1.8 | Sorted letters as a string | `py.strings-basics.split-join.sorted-letters` | |
| 1.9 | Join numbers with commas | `py.strings-basics.split-join.join-numbers` | |
| 1.10 | First 3 and last 2 chars | `py.strings-basics.slicing.first-last-chars` | one tuple `('lee', 'de')` |
| 2.1 | Last element | `py.lists-core.index-and-unpack.last-element` | |
| 2.2 | Sorted copy, descending | `py.lists-core.sort-and-sorted.sorted-desc-copy` | also checks `nums` unchanged |
| 2.3 | Append 9, pop it | `py.lists-core.list-ends.append-then-pop` | |
| 2.4 | Reversed copy | `py.lists-core.sort-and-sorted.reversed-copy` | |
| 2.5 | Insert 0 at the front | `py.lists-core.list-ends.insert-front` | |
| 2.6 | Five zeros | `py.lists-core.shallow-copies.five-zeros` | |
| 2.7 | 3×4 grid, set row 1 col 2 | `py.grids.build-rows.zero-grid-set` | |
| 2.8 | Rows and columns | `py.grids.neighbours.grid-dims` | |
| 2.9 | Swap first and last | `py.lists-core.index-and-unpack.swap-first-last` | |
| 2.10 | Stack push/peek/pop/empty | `py.stacks-queues.list-as-stack.stack-basics` | pops into `a`, `b` so the check sees them |
| 3.1 | Count with `.get` | `py.dicts.get-default.count-with-get` | |
| 3.2 | Key with the largest count | `py.dicts.rank-by-value.max-key` | |
| 3.3 | Group with `setdefault` | `py.dicts.setdefault.group-with-setdefault` | |
| 3.4 | Value → index in one line | `py.dicts.build-in-one-line.value-to-index` | |
| 3.5 | Print `key: value` | `py.dicts.iterate-and-test.print-pairs` | |
| 3.6 | Remove `'b'` safely | `py.dicts.get-default.pop-safely` | loops over two dicts, one without `'b'`, so "also works if missing" is checked |
| 3.7 | Duplicates in one expression | `py.sets-tuples.set-membership.has-duplicates` | |
| 3.8 | Elements in both | `py.sets-tuples.set-operators.common-elements` | |
| 3.9 | In the first only | `py.sets-tuples.set-operators.only-in-first` | |
| 3.10 | A list as a dict key | `py.sets-tuples.hashable-keys.list-as-key` | fix |
| 4.1 | Counter, missing key | `py.collections.counter-basics.counter-missing-key` | |
| 4.2 | Top 2 most common | `py.collections.counter-basics.most-common` | |
| 4.3 | Group by length, `defaultdict` | `py.collections.defaultdict-factory.group-by-length` | |
| 4.4 | Queue, O(1) dequeue | `py.collections.deque-ends.queue-popleft` | |
| 4.5 | Print 4..0 with `range` | `py.loops.range-bounds.countdown` | |
| 4.6 | Index and value together | `py.loops.enumerate.enumerate-pairs` | |
| 4.7 | Pair two sequences | `py.loops.zip.zip-pairs` | |
| 4.8 | Adjacent pairs | `py.loops.zip.adjacent-pairs-zip` | |
| 4.9 | Every other number (way 1) | `py.loops.range-bounds.every-other-step` | |
| 4.9 | Every other number (way 2) | `py.loops.range-bounds.every-other-slice` | |
| 4.10 | Pointers inward | `py.loops.while-guards.two-pointers-inward` | |
| 5.1 | Squares | `py.comprehensions.list-comp.squares` | |
| 5.2 | Even numbers | `py.comprehensions.list-comp.evens` | |
| 5.3 | Set of first letters | `py.comprehensions.set-dict-comps.first-letters` | |
| 5.4 | Sort by the letter | `py.sorting.key-functions.by-second-item` | |
| 5.5 | Start asc, end desc | `py.sorting.descending.start-asc-end-desc` | |
| 5.6 | Sort by length | `py.sorting.key-functions.by-length` | |
| 5.7 | Keys by value, largest first | `py.sorting.dict-sorting.keys-by-value-desc` | |
| 5.8 | Ints with `map` | `py.comprehensions.map-filter-reduce.map-int` | |
| 5.9 | Drop empty strings, `filter` | `py.comprehensions.map-filter-reduce.filter-empty` | |
| 5.10 | All values zero? | `py.comprehensions.all-any.all-zero` | |
| 5.10 | Any negative? | `py.comprehensions.all-any.any-negative` | |
| 6.1 | `-7 // 2` vs truncation | `py.numbers.floor-division-modulo.floor-vs-trunc` | both results as a tuple |
| 6.2 | Last digit, without last digit | `py.numbers.digit-loops.last-digit` | |
| 6.3 | Ceiling of 7 / 2 | `py.numbers.floor-division-modulo.ceil-div` | as a function (`ceil_div(7, 2) == 4`) |
| 6.4 | Running minimum from infinity | `py.conditions.comparisons.running-min` | |
| 6.5 | `'even'` or `'odd'` | `py.conditions.conditional-expression.parity` | as a function (`parity(7) == 'odd'`) |
| 6.6 | Top or `-1` | `py.conditions.conditional-expression.peek` | as a function (`peek([]) == -1`) |
| 6.7 | Pop while top > 2 | `py.conditions.while-conditions.pop-while` | as a function (`[1, 3, 5]` → `[1]`) |
| 6.8 | `node is None` | `py.conditions.none-checks.is-none` | a hidden class makes `== None` and `not node` fail |
| 6.9 | Binary and back | `py.numbers.bases.bin-and-back` | |
| 6.10 | Which are falsy | `py.conditions.truthiness.falsy-values` | |
| 7.1 | `ListNode` from memory | `py.classes.node-classes.list-node` | |
| 7.2 | `1 → 2 → 3` in one line | `py.linked-lists.build-nodes.build-one-line` | |
| 7.3 | Walk and print | `py.linked-lists.walk-with-cur.print-walk` | |
| 7.4 | Count the nodes | `py.linked-lists.walk-with-cur.count-nodes` | |
| 7.5 | Build from a list, dummy node | `py.linked-lists.dummy-head.build-dummy` | `cur` (house name); the sheet's `tail` is an accepted alternative |
| 7.6 | Class `Clicker` | `py.classes.methods-and-self.clicker` | |
| 7.7 | Class `Stack` | `py.classes.stack-designs.stack-class` | |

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

The sheet's "My misses" section is the app's "note a miss" box (`content/_inbox/misses.md`); `/process-misses` in Claude Code turns each entry into a concept file of questions in `content/questions/my-misses/`.
