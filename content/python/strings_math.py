# ---
# id: py.strings-math
# title: String and number built-ins
# kind: idiom
# topics: [strings-builtin, string]
# structures: [string]
# difficulty: easy
# sources: [core]
# items:
#   - id: split-join
#     title: split, join, isalnum and isdigit
#     tags: [gotcha]
#     notes: split() with no argument splits on runs of whitespace and drops empty
#       strings; split(" ") keeps them. Build strings with "".join(parts), not += in a
#       loop. isdigit() is False for "-3", so it does not accept negative numbers.
#   - id: ord-chr
#     title: Letter index with ord and chr
#     patterns: [counting]
#     structures: [array, string]
#     notes: ord(c) - ord("a") maps a..z to 0..25 and chr(ord("a") + i) maps back. The
#       26-slot count becomes a hashable anagram key once wrapped in tuple().
#   - id: divmod-math
#     title: divmod, gcd, comb and isqrt
#     topics: [math, number-theory, combinatorics]
#     structures: []
#     tags: [gotcha]
#     notes: n, d = divmod(n, 10) peels off the last digit; with a negative n it floors
#       (divmod(-7, 2) is (-4, 1)). math.isqrt is the exact integer square root with no
#       float rounding, math.comb(n, k) is n choose k and gcd(0, x) is x.
# ---
import math

line = "  race a  car "
tokens = ["12", "x", "7", "-3"]
word = "banana"

# @item split-join
words = line.split()
spaced = " ".join(reversed(words))
cleaned = "".join(c.lower() for c in line if c.isalnum())
numbers = [int(t) for t in tokens if t.isdigit()]

# @item ord-chr
freq = [0] * 26
for c in word:
    freq[ord(c) - ord("a")] += 1
key = tuple(freq)
third = chr(ord("a") + 2)

# @item divmod-math
n = 4096
digit_sum = 0
while n:
    n, d = divmod(n, 10)
    digit_sum += d
g = math.gcd(12, 18)
pairs = math.comb(5, 2)
root = math.isqrt(30)


# @tests
def test_split_join():
    assert words == ["race", "a", "car"]
    assert spaced == "car a race"
    assert cleaned == "raceacar"
    assert numbers == [12, 7]
    assert "a  b".split(" ") == ["a", "", "b"]
    assert "".split() == [] and "".join([]) == ""


def test_ord_chr():
    assert freq[0] == 3 and freq[1] == 1 and freq[13] == 2
    assert sum(freq) == len(word)
    nab = [0] * 26
    for c in "nabana":
        nab[ord(c) - ord("a")] += 1
    assert tuple(nab) == key
    assert third == "c"
    assert chr(ord("a") + 25) == "z"


def test_divmod_math():
    assert digit_sum == 4 + 0 + 9 + 6 and n == 0
    assert divmod(-7, 2) == (-4, 1)
    assert g == 6 and math.gcd(0, 7) == 7
    assert pairs == 10 and math.comb(3, 5) == 0
    assert root == 5
    assert math.isqrt(10**30) == 10**15
    assert math.isqrt(48) ** 2 != 48 and math.isqrt(49) ** 2 == 49
