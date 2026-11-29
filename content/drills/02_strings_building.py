# ---
# id: drill.strings-building
# title: "Strings: building and parsing"
# kind: drill
# topics: [string, strings-builtin, parsing]
# structures: [string, array, hashmap]
# difficulty: medium
# notes: Building strings efficiently, parsing them back, formatting and letter counts.
# items:
#   - id: letter-indices
#     title: Letters to 0-25 indices
#     drill_type: write
#     difficulty: easy
#     prompt: Turn each letter of "abc" into its 0–25 index, as a list.
#     expect: "[0, 1, 2]"
#     tags: [seed]
#     notes: ord(c) - ord("a") maps a..z to 0..25, the index behind every 26-slot
#       count list.
#   - id: count-26
#     title: 26-slot count list
#     drill_type: write
#     difficulty: medium
#     prompt: Build `count`, a 26-slot count list for "aab".
#     check: count[0] == 2 and count[1] == 1 and sum(count) == 3 and len(count) == 26
#     tags: [seed]
#     notes: A fixed list of 26 counters is O(1) space, compares with == and becomes
#       a dict key with tuple(count).
#   - id: parts-then-join
#     title: Append parts, then join once
#     drill_type: translate
#     difficulty: medium
#     prompt: |-
#       Rewrite so the loop appends to a list `parts` and `res` comes from one `join` at the end.
#       ```python
#       res = ""
#       for w in words:
#           res += w.upper() + " "
#       res = res.rstrip()
#       ```
#     check: "res == 'GO PY RS'"
#     notes: Each += may copy the whole string (O(n^2) overall); appending to a list
#       and joining once is O(n).
#   - id: digit-sum
#     title: Digit sum through str
#     drill_type: write
#     difficulty: easy
#     prompt: The sum of the digits of `n`, going through `str`, in one expression.
#     expect: "29"
#     notes: str(n) gives the digits as characters and int(d) turns each back; the
#       math way uses n % 10 and n // 10.
#   - id: digits-to-int
#     title: Digit string to int by hand
#     drill_type: write
#     difficulty: medium
#     prompt: Turn the digit string `s` into the int `n` one digit at a time, using
#       only `ord` (no `int`).
#     check: n == 4096 and type(n) is int
#     notes: Shift what you have one place left (n * 10), then add the new digit;
#       the core of atoi-style parsing.
#   - id: parse-pairs
#     title: Parse key=value pairs into a dict
#     drill_type: write
#     difficulty: hard
#     prompt: Parse `cfg` into `d`, a dict from each key to its value as an int, with
#       one dict comprehension.
#     check: "d == {'a': 1, 'b': 2, 'c': 30}"
#     notes: split(",") gives the pairs, split("=") gives key and value; the inner
#       generator lets the comprehension unpack both.
#   - id: split-many-delims
#     title: Split on several delimiters
#     drill_type: write
#     difficulty: medium
#     prompt: Split `text` into words where any run of commas, semicolons and spaces
#       separates them, with `re.split`.
#     expect: "['a', 'b', 'c', 'd']"
#     notes: A character class matches any one delimiter and + merges a run of them,
#       so no empty strings appear.
#   - id: maketrans
#     title: Character mapping with maketrans
#     drill_type: write
#     difficulty: medium
#     prompt: Complement `dna` by mapping "ACGT" to "TGCA", with `str.maketrans`
#       and `translate`.
#     expect: "'CTAATGT'"
#     notes: maketrans pairs the two strings position by position; an optional third
#       string lists characters to delete.
#   - id: fstring-repr-width
#     title: f-string with repr, width and decimals
#     drill_type: write
#     difficulty: hard
#     prompt: |-
#       Build `line` with one f-string: the repr of `name` left-aligned in 7 columns, then `score` with 2 decimals right-aligned in 6 columns.
#     check: "line == repr('ann') + '    7.50'"
#     notes: The conversion comes before the format spec ({name!r:<7}); strings align
#       left by default, numbers right.
#   - id: fstring-zero-pad
#     title: Zero padding and alignment in f-strings
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       n = 7
#       f"{n:03}|{n:>3}|{n:<3}|"
#       ```
#     expect: "'007|  7|7  |'"
#     notes: A leading 0 in the width pads with zeros; < and > pick the side, and
#       numbers go right by default.
#   - id: binary-zfill
#     title: Fixed-width binary with zfill
#     drill_type: write
#     difficulty: medium
#     prompt: The 8-character binary string of `n` without its "0b" prefix, with `bin`
#       and `zfill`.
#     expect: "'00000101'"
#     notes: bin() adds a 0b prefix, so slice it off first; zfill pads with zeros on
#       the left (after any sign).
#   - id: repeat-row
#     title: Rows with string multiplication
#     drill_type: write
#     difficulty: easy
#     prompt: |-
#       Build `row`, row `i` of a star pyramid of height `n`: `n - i` spaces then `2 * i - 1` stars, with string multiplication.
#     check: "row == '  *****'"
#     notes: str * int repeats the string (0 or less gives ""); * binds tighter than
#       +, but the counts still need parentheses.
#   - id: last-index-map
#     title: Map each character to its last index
#     drill_type: write
#     difficulty: medium
#     prompt: Build `last`, mapping each character of `s` to the index of its last
#       occurrence, with a dict comprehension.
#     check: "last == {'a': 3, 'b': 4, 'c': 2}"
#     notes: Later duplicates overwrite earlier keys, so the comprehension keeps the
#       last index; to keep the first, only set a key once.
#   - id: sorted-signature
#     title: Sorted-letters signatures
#     drill_type: write
#     difficulty: easy
#     prompt: Build `sigs`, the set of the sorted-letters signatures (as strings) of
#       the words in `words`, with a set comprehension.
#     check: "sigs == {'aet', 'ant'}"
#     notes: Anagrams share one sorted string, so it works as a grouping key;
#       O(k log k) per word of length k.
#   - id: compare-count-lists
#     title: Compare count lists
#     drill_type: write
#     difficulty: medium
#     prompt: Using `counts`, list the words in `words` whose 26-slot count list
#       equals that of `target`, in one comprehension.
#     expect: "['enlist', 'inlets']"
#     notes: Lists compare slot by slot with ==, so two 26-slot lists match exactly
#       when every letter count does.
#   - id: immutable-fix
#     title: Change a letter of an immutable string
#     drill_type: fix
#     difficulty: easy
#     prompt: |-
#       This should change the first letter of `s` to "J", but it raises. Fix it in one line.
#       ```python
#       s[0] = "J"
#       ```
#     check: "s == 'Jello, World'"
#     notes: Strings can't be changed in place; build a new one from a slice (or edit
#       list(s) and join it).
# ---
import re

# @item letter-indices
[ord(c) - ord("a") for c in "abc"]

# @item count-26
count = [0] * 26
for c in "aab":
    count[ord(c) - ord("a")] += 1

# @item parts-then-join
# @setup
words = ["go", "py", "rs"]
# @answer
parts = []
for w in words:
    parts.append(w.upper())
res = " ".join(parts)

# @item digit-sum
# @setup
n = 9875
# @answer
sum(int(d) for d in str(n))
# @alt
sum(map(int, str(n)))
# @alt
sum([int(d) for d in str(n)])

# @item digits-to-int
# @setup
s = "4096"
# @answer
n = 0
for c in s:
    n = n * 10 + ord(c) - ord("0")

# @item parse-pairs
# @setup
cfg = "a=1,b=2,c=30"
# @answer
d = {k: int(v) for k, v in (p.split("=") for p in cfg.split(","))}
# @alt
d = {k: int(v) for k, v in [p.split("=") for p in cfg.split(",")]}

# @item split-many-delims
# @setup
text = "a, b;;c d"
# @answer
re.split(r"[,; ]+", text)
# @alt
re.split("[,; ]+", text)

# @item maketrans
# @setup
dna = "GATTACA"
# @answer
dna.translate(str.maketrans("ACGT", "TGCA"))

# @item fstring-repr-width
# @setup
name, score = "ann", 7.5
# @answer
line = f"{name!r:<7}{score:>6.2f}"
# @alt
line = f"{name!r:<7}{score:6.2f}"
# @alt
line = f"{name!r:7}{score:>6.2f}"
# @alt
line = f"{name!r:7}{score:6.2f}"

# @item fstring-zero-pad
"007|  7|7  |"

# @item binary-zfill
# @setup
n = 5
# @answer
bin(n)[2:].zfill(8)

# @item repeat-row
# @setup
n, i = 5, 3
# @answer
row = " " * (n - i) + "*" * (2 * i - 1)

# @item last-index-map
# @setup
s = "abcab"
# @answer
last = {c: i for i, c in enumerate(s)}

# @item sorted-signature
# @setup
words = ["eat", "tea", "tan", "ate", "nat"]
# @answer
sigs = {"".join(sorted(w)) for w in words}


# @item compare-count-lists
# @setup
def counts(w):
    res = [0] * 26
    for c in w:
        res[ord(c) - ord("a")] += 1
    return res


target = "listen"
words = ["enlist", "google", "inlets", "banana"]
# @answer
[w for w in words if counts(w) == counts(target)]

# @item immutable-fix
# @setup
s = "Hello, World"
# @answer
s = "J" + s[1:]

# @tests
