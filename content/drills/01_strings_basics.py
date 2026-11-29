# ---
# id: drill.strings-basics
# title: "Strings: basics"
# kind: drill
# topics: [string, strings-builtin, slicing]
# structures: [string]
# difficulty: easy
# notes: Indexing, slicing and the everyday string methods, typed from memory.
# items:
#   - id: reverse
#     title: Reverse a string
#     drill_type: write
#     difficulty: easy
#     prompt: Reverse `s`.
#     expect: "'dlroW ,olleH'"
#     tags: [seed]
#     notes: A slice with step -1 walks backwards and builds a new string; O(n).
#   - id: lower-alnum
#     title: Lowercase and keep letters and digits
#     drill_type: write
#     difficulty: medium
#     prompt: Lowercase `s` and keep only letters/digits, as one string.
#     expect: "'helloworld'"
#     check: rerun(s="Ab 12, c!") == "ab12c"
#     tags: [seed]
#     notes: Filter with isalnum inside one join; the usual first step of a
#       palindrome check that ignores punctuation.
#   - id: reverse-words
#     title: Reverse the word order
#     drill_type: write
#     difficulty: medium
#     prompt: Reverse the word order of "the sky is blue".
#     expect: "'blue is sky the'"
#     tags: [seed]
#     notes: split() with no argument also drops extra spaces; [::-1] reverses the
#       list of words, not the characters.
#   - id: index-to-letter
#     title: Index back to a letter
#     drill_type: write
#     difficulty: easy
#     prompt: Turn index `3` back into its lowercase letter, with `chr`.
#     expect: "'d'"
#     tags: [seed]
#     notes: chr and ord are inverses; add the index to ord("a") and convert back.
#   - id: sorted-letters
#     title: Sort the letters of a string
#     drill_type: write
#     difficulty: easy
#     prompt: Sort the letters of "dcba", as a string.
#     expect: "'abcd'"
#     tags: [seed]
#     notes: sorted() on a string gives a list of characters; join turns it back
#       into a string. O(n log n).
#   - id: join-numbers
#     title: Join numbers with commas
#     drill_type: write
#     difficulty: easy
#     prompt: Join `nums` into one string with commas.
#     expect: "'1,2,3'"
#     tags: [seed]
#     notes: join only accepts strings, so convert the ints with map(str, ...) first.
#   - id: first-last-chars
#     title: First and last characters by slicing
#     drill_type: write
#     difficulty: easy
#     prompt: The first 3 chars and the last 2 chars of "leetcode", as a tuple.
#     expect: "('lee', 'de')"
#     tags: [seed]
#     notes: Slices clamp to the bounds, so "ab"[:3] is just "ab", with no error.
#   - id: slice-step
#     title: Negative indices and slice steps
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       w = "abcdefg"
#       w[-1], w[5:1:-2], w[::-3]
#       ```
#     expect: "('g', 'fd', 'gda')"
#     notes: With a negative step the start is the larger index and the stop is
#       still excluded; an omitted start means the last character.
#   - id: case-methods
#     title: Case methods
#     drill_type: write
#     difficulty: easy
#     prompt: Give `w` in lower case, upper case and title case, as a tuple.
#     expect: "('mixed case', 'MIXED CASE', 'Mixed Case')"
#     notes: Strings are immutable, so each method returns a new string and `w`
#       stays as it was.
#   - id: strip-sides
#     title: strip, lstrip and rstrip
#     drill_type: write
#     difficulty: easy
#     prompt: Strip whitespace from `raw` on both ends, then only on the left, then
#       only on the right, as a tuple.
#     expect: "('hi there', 'hi there  ', '  hi there')"
#     notes: With no argument they remove any whitespace (spaces, tabs, newlines);
#       inner spaces stay.
#   - id: split-vs-space
#     title: Splitting on whitespace vs on one space
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       line = " a  b "
#       line.split(), line.split(" ")
#       ```
#     expect: "(['a', 'b'], ['', 'a', '', 'b', ''])"
#     notes: split() splits on runs of whitespace and drops empty pieces; split(" ")
#       gives an empty string for every extra space and at each end.
#   - id: find-vs-index
#     title: find instead of index
#     drill_type: fix
#     difficulty: medium
#     prompt: |-
#       `first_at` should return -1 when `ch` is not in `s`, but it raises. Fix it.
#       ```python
#       def first_at(s, ch):
#           return s.index(ch)
#       ```
#     check: "first_at('banana', 'n') == 2 and first_at('banana', 'z') == -1"
#     notes: find returns -1 when the substring is missing, index raises ValueError;
#       rfind and rindex search from the right.
#   - id: count-replace
#     title: Substring test, count and replace
#     drill_type: write
#     difficulty: medium
#     prompt: Whether "nan" is in `w`, how many times "an" occurs, and `w` with each
#       one of those replaced by "AN", as a tuple.
#     expect: "(True, 2, 'bANANa')"
#     notes: count counts non-overlapping matches; replace returns a new string (a
#       third argument limits how many).
#   - id: prefix-suffix
#     title: startswith and endswith
#     drill_type: write
#     difficulty: medium
#     prompt: The names in `files` that end with ".py" but don't start with "test_",
#       with a list comprehension.
#     expect: "['a.py']"
#     notes: Both also take a tuple of options, e.g. f.endswith((".py", ".pyi")).
#   - id: char-classes
#     title: Character class methods
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       "ab3".isalnum(), "ab3".isalpha(), "-5".isdigit(), " \t".isspace(), "".isspace()
#       ```
#     expect: "(True, False, False, True, False)"
#     notes: Every is* method is False on the empty string, and "-5".isdigit() is
#       False because of the sign.
#   - id: missing-letters
#     title: Missing letters with string.ascii_lowercase
#     drill_type: translate
#     difficulty: medium
#     prompt: |-
#       Rewrite this loop as one `join` over `string.ascii_lowercase`.
#       ```python
#       missing = ""
#       for c in "abcdefghijklmnopqrstuvwxyz":
#           if c not in t:
#               missing += c
#       ```
#     check: "missing == 'alyz'"
#     notes: string.ascii_lowercase is the alphabet a to z, already in order.
# ---
import string

# @item reverse
# @setup
s = "Hello, World"
# @answer
s[::-1]
# @alt
"".join(reversed(s))

# @item lower-alnum
# @setup
s = "Hello, World"
# @answer
"".join(c for c in s.lower() if c.isalnum())
# @alt
"".join([c for c in s.lower() if c.isalnum()])
# @alt
"".join(filter(str.isalnum, s.lower()))

# @item reverse-words
" ".join("the sky is blue".split()[::-1])
# @alt
" ".join(reversed("the sky is blue".split()))

# @item index-to-letter
chr(3 + ord("a"))
# @alt
chr(ord("a") + 3)

# @item sorted-letters
"".join(sorted("dcba"))

# @item join-numbers
# @setup
nums = [1, 2, 3]
# @answer
",".join(map(str, nums))
# @alt
",".join(str(x) for x in nums)
# @alt
",".join([str(x) for x in nums])

# @item first-last-chars
"leetcode"[:3], "leetcode"[-2:]
# @alt
("leetcode"[:3], "leetcode"[-2:])

# @item slice-step
("g", "fd", "gda")
# @alt
"g", "fd", "gda"

# @item case-methods
# @setup
w = "mIxEd cAsE"
# @answer
w.lower(), w.upper(), w.title()
# @alt
(w.lower(), w.upper(), w.title())

# @item strip-sides
# @setup
raw = "  hi there  "
# @answer
raw.strip(), raw.lstrip(), raw.rstrip()
# @alt
(raw.strip(), raw.lstrip(), raw.rstrip())

# @item split-vs-space
(["a", "b"], ["", "a", "", "b", ""])
# @alt
["a", "b"], ["", "a", "", "b", ""]


# @item find-vs-index
def first_at(s, ch):
    return s.find(ch)


# @item count-replace
# @setup
w = "banana"
# @answer
"nan" in w, w.count("an"), w.replace("an", "AN")
# @alt
("nan" in w, w.count("an"), w.replace("an", "AN"))

# @item prefix-suffix
# @setup
files = ["test_a.py", "a.py", "b.txt"]
# @answer
[f for f in files if f.endswith(".py") and not f.startswith("test_")]

# @item char-classes
(True, False, False, True, False)
# @alt
True, False, False, True, False

# @item missing-letters
# @setup
t = "the quick brown fox jumps over the dog"
# @answer
missing = "".join(c for c in string.ascii_lowercase if c not in t)
# @alt
missing = "".join([c for c in string.ascii_lowercase if c not in t])

# @tests
