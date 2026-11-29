# ---
# id: drill.strings-patterns
# title: "Strings: interview patterns"
# kind: drill
# topics: [string, hashing]
# patterns: [two-pointers, sliding-window, counting]
# structures: [string, counter, array]
# difficulty: medium
# notes: The string checks that open many interview problems, typed from memory.
# items:
#   - id: palindrome-slice
#     title: Palindrome check in one expression
#     drill_type: write
#     difficulty: easy
#     prompt: Check if `t` is a palindrome in one expression.
#     expect: "True"
#     check: rerun(t="ab") is False and rerun(t="abba") is True
#     tags: [seed]
#     notes: Comparing with the reversed copy is O(n) time and O(n) extra space.
#   - id: palindrome-clean
#     title: Palindrome after cleaning
#     drill_type: write
#     difficulty: medium
#     prompt: |-
#       Write `is_pal(s)`: true when `s` reads the same both ways once lower-cased with only letters and digits kept; build a cleaned copy and compare it with a slice.
#     check: "is_pal('Step on no pets!') and not is_pal('1aba2') and not is_pal('ab') and is_pal('')"
#     notes: Short and clear, but the cleaned copy costs O(n) extra space; two
#       pointers avoid it.
#   - id: palindrome-two-pointers
#     title: Palindrome with two pointers
#     drill_type: write
#     difficulty: hard
#     prompt: |-
#       Write `is_pal(s)` with two pointers and O(1) extra space: skip characters that are not letters or digits and compare the rest ignoring case.
#     check: "is_pal('Step on no pets!') and is_pal('.,') and is_pal('') and not is_pal('abca') and not is_pal('1a') and not is_pal('a1') and not is_pal('Ab, c.')"
#     notes: Each inner loop also checks l < r, so the pointers never cross or run
#       off the ends; O(n) time.
#   - id: anagram-sorted
#     title: Anagram check with sorted
#     drill_type: write
#     difficulty: easy
#     prompt: Are `a` and `b` anagrams? One expression with `sorted`.
#     expect: "True"
#     notes: Sorting both is O(n log n); fine for short words, and the lengths are
#       compared for free.
#   - id: anagram-get-to-counter
#     title: Anagram counts with Counter
#     drill_type: translate
#     difficulty: easy
#     prompt: |-
#       Rewrite as one line with `Counter`.
#       ```python
#       ca, cb = {}, {}
#       for c in a:
#           ca[c] = ca.get(c, 0) + 1
#       for c in b:
#           cb[c] = cb.get(c, 0) + 1
#       same = ca == cb
#       ```
#     check: same is True
#     notes: Counter builds the same counts in one pass and == compares them like
#       dicts; O(n).
#   - id: anagram-26-slots
#     title: Anagram check with one 26-slot list
#     drill_type: write
#     difficulty: medium
#     prompt: |-
#       Write `is_anagram(a, b)` for lowercase words with one 26-slot list: +1 for each letter of `a`, -1 for each letter of `b`, then check every slot is zero.
#     check: "is_anagram('anagram', 'nagaram') and not is_anagram('rat', 'car') and not is_anagram('ab', 'a') and not is_anagram('aab', 'abb') and is_anagram('', '')"
#     notes: Any nonzero slot means some letter count differs, which also catches
#       different lengths; O(n) time, O(1) space.
#   - id: sorted-returns-list
#     title: What sorted() returns for a string
#     drill_type: predict
#     difficulty: easy
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       sorted("bca") == "abc", sorted("bca")
#       ```
#     expect: "(False, ['a', 'b', 'c'])"
#     notes: sorted() always returns a list, so join it before comparing it with a
#       string.
#   - id: first-unique
#     title: First unique character
#     drill_type: write
#     difficulty: medium
#     prompt: |-
#       Write `first_unique(s)`: the index of the first character that appears exactly once in `s`, or -1, in O(n) with `Counter`.
#     check: "first_unique('swiss') == 1 and first_unique('abcabd') == 2 and first_unique('xx') == -1 and first_unique('z') == 0"
#     notes: Two passes, count everything and then scan in order for the first count
#       of 1; O(n) time.
#   - id: rle-encode
#     title: Run-length encode
#     drill_type: write
#     difficulty: hard
#     prompt: |-
#       Write `encode(s)`: run-length encode `s` ("aaab" gives "3a1b") with a `for` loop over indices that tracks where the current run started, appending pieces and joining once.
#     check: "encode('aaabccdddd') == '3a1b2c4d' and encode('') == '' and encode('z') == '1z' and encode('a' * 12 + 'b') == '12a1b'"
#     notes: A run ends at the end of the string or where the character changes;
#       looping to len(s) inclusive flushes the last run.
#   - id: rle-decode
#     title: Run-length decode
#     drill_type: write
#     difficulty: medium
#     prompt: |-
#       Write `decode(s)`, the inverse of run-length encoding: each count (maybe several digits) comes before its character, so "2a10b" gives "aa" plus ten "b".
#     check: "decode('3a1b2c') == 'aaabcc' and decode('12x1y') == 'x' * 12 + 'y' and decode('') == ''"
#     notes: Build a multi-digit count with n * 10 + digit and reset it after each
#       letter.
#   - id: window-longest-unique
#     title: Sliding window with character counts
#     drill_type: write
#     difficulty: hard
#     prompt: |-
#       Write `longest_unique(s)`: the length of the longest substring with no repeated character, using a sliding window whose character counts live in a `Counter` and which shrinks from the left while the new character repeats.
#     check: "longest_unique('abcdbef') == 5 and longest_unique('aaaa') == 1 and longest_unique('') == 0 and longest_unique('abba') == 2 and longest_unique('tmmzuxt') == 5"
#     notes: Grow on the right, shrink from the left while the window is invalid;
#       each index enters and leaves once, so O(n).
#   - id: zip-shortest
#     title: zip(*strs) stops at the shortest word
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       strs = ["cat", "ca", "cart"]
#       list(zip(*strs))
#       ```
#     expect: "[('c', 'c', 'c'), ('a', 'a', 'a')]"
#     notes: zip(*strs) yields the columns of the words and stops at the shortest
#       one, so a prefix scan never indexes past a word.
#   - id: lcp-takewhile
#     title: Longest common prefix with zip and takewhile
#     drill_type: fix
#     difficulty: hard
#     prompt: |-
#       `lcp` should return the longest common prefix of `strs`, but for ["abcx", "abdx"] it gives "abx". Fix it with `takewhile`, keeping one expression.
#       ```python
#       def lcp(strs):
#           return "".join(c[0] for c in zip(*strs) if len(set(c)) == 1)
#       ```
#     check: "lcp(['abcx', 'abdx', 'abex']) == 'ab' and lcp(['solo']) == 'solo' and lcp([]) == '' and lcp(['', 'a']) == '' and lcp(['ab', 'abc']) == 'ab'"
#     notes: An if filter keeps matching columns that come after a mismatch;
#       takewhile stops at the first column that differs.
# ---
import re
from collections import Counter
from itertools import takewhile

# @item palindrome-slice
# @setup
t = "racecar"
# @answer
t == t[::-1]


# @item palindrome-clean
def is_pal(s):
    t = "".join(c for c in s.lower() if c.isalnum())
    return t == t[::-1]


# @alt
def is_pal(s):
    t = "".join([c for c in s.lower() if c.isalnum()])
    return t == t[::-1]


# @alt
def is_pal(s):
    t = [c for c in s.lower() if c.isalnum()]
    return t == t[::-1]


# @item palindrome-two-pointers
def is_pal(s):
    l, r = 0, len(s) - 1
    while l < r:
        while l < r and not s[l].isalnum():
            l += 1
        while l < r and not s[r].isalnum():
            r -= 1
        if s[l].lower() != s[r].lower():
            return False
        l, r = l + 1, r - 1
    return True


# @item anagram-sorted
# @setup
a, b = "listen", "silent"
# @answer
sorted(a) == sorted(b)

# @item anagram-get-to-counter
# @setup
a, b = "night", "thing"
# @answer
same = Counter(a) == Counter(b)


# @item anagram-26-slots
def is_anagram(a, b):
    count = [0] * 26
    for c in a:
        count[ord(c) - ord("a")] += 1
    for c in b:
        count[ord(c) - ord("a")] -= 1
    return all(v == 0 for v in count)


# @alt
def is_anagram(a, b):
    count = [0] * 26
    for c in a:
        count[ord(c) - ord("a")] += 1
    for c in b:
        count[ord(c) - ord("a")] -= 1
    return not any(count)


# @item sorted-returns-list
(False, ["a", "b", "c"])
# @alt
False, ["a", "b", "c"]


# @item first-unique
def first_unique(s):
    count = Counter(s)
    for i, c in enumerate(s):
        if count[c] == 1:
            return i
    return -1


# @item rle-encode
def encode(s):
    res = []
    start = 0
    for i in range(1, len(s) + 1):
        if i == len(s) or s[i] != s[start]:
            res.append(f"{i - start}{s[start]}")
            start = i
    return "".join(res)


# @item rle-decode
def decode(s):
    res = []
    n = 0
    for c in s:
        if c.isdigit():
            n = n * 10 + int(c)
        else:
            res.append(c * n)
            n = 0
    return "".join(res)


# @alt
def decode(s):
    return "".join(c * int(n) for n, c in re.findall(r"(\d+)(\D)", s))


# @item window-longest-unique
def longest_unique(s):
    count = Counter()
    l = 0
    res = 0
    for r, c in enumerate(s):
        count[c] += 1
        while count[c] > 1:
            count[s[l]] -= 1
            l += 1
        res = max(res, r - l + 1)
    return res


# @item zip-shortest
[("c", "c", "c"), ("a", "a", "a")]


# @item lcp-takewhile
def lcp(strs):
    return "".join(c[0] for c in takewhile(lambda c: len(set(c)) == 1, zip(*strs)))


# @tests
