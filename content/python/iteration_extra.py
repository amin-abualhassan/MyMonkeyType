# ---
# id: py.iteration-extra
# title: Short-circuit checks, backward loops and groupby runs
# kind: idiom
# topics: [iteration]
# difficulty: easy
# sources: [core]
# items:
#   - id: short-circuit
#     title: Short-circuit checks with any and all over generators
#     topics: [iteration, control-flow]
#     structures: [generator]
#     tags: [gotcha]
#     related: [py.slicing-flow]
#     notes: Pass a generator, not a list. any(f(x) for x in xs) stops at the first True
#       and all at the first False, but any([f(x) for x in xs]) calls f on every item
#       first. zip(nums, nums[1:]) pairs neighbours for an is-sorted check.
#   - id: enumerate-reversed
#     title: Loop backwards with indices
#     structures: [array]
#     tags: [gotcha]
#     notes: reversed(enumerate(xs)) raises TypeError because enumerate is an iterator,
#       so wrap it in list() (an O(n) copy) or count down with
#       range(len(xs) - 1, -1, -1), whose stop of -1 is exclusive and so includes 0.
#   - id: groupby-rle
#     title: Run-length encoding and streaks with groupby
#     topics: [iteration, string]
#     structures: [string, iterator]
#     difficulty: medium
#     blanks: ["groupby(days, key=lambda d: d > 0)"]
#     related: [py.itertools]
#     complexity: {time: "O(n)", space: "O(n)"}
#     notes: groupby yields (key, run) for each run of consecutive equal keys; count a
#       run with len(list(g)) before the next step, which consumes it. key= groups by a
#       derived value, such as "positive or not".
# ---
import math
import random
import re
from itertools import groupby

calls = []


def is_prime(x: int) -> bool:
    calls.append(x)
    return x > 1 and all(x % d for d in range(2, math.isqrt(x) + 1))


nums = [1, 3, 3, 7]
board = [[1, 2], [3, 3]]
candidates = [8, 9, 7, 10, 12]
vals = [3, 8, 2, 5, 1]

# @item short-circuit
is_sorted = all(a <= b for a, b in zip(nums, nums[1:]))  # @blank
rows_unique = all(len(set(row)) == len(row) for row in board)
has_prime = any(is_prime(x) for x in candidates)

# @item enumerate-reversed
suffix_max = [0] * len(vals)
best = -float("inf")
for i in range(len(vals) - 1, -1, -1):  # @blank
    best = max(best, vals[i])
    suffix_max[i] = best
last_even = -1
for i, x in reversed(list(enumerate(vals))):  # @blank
    if x % 2 == 0:
        last_even = i
        break


# @item groupby-rle
def encode(s: str) -> str:
    return "".join(f"{len(list(g))}{ch}" for ch, g in groupby(s))


def longest_streak(days: list[int]) -> int:
    runs = [len(list(g)) for up, g in groupby(days, key=lambda d: d > 0) if up]
    return max(runs, default=0)


# @tests
def test_short_circuit():
    assert is_sorted and not rows_unique
    assert has_prime
    assert calls == [8, 9, 7]
    calls.clear()
    assert any([is_prime(x) for x in candidates])
    assert calls == candidates
    assert all(a <= b for a, b in zip([], []))
    assert not all(a <= b for a, b in zip([2, 1], [1]))
    assert not any(x > 9 for x in nums)


def test_enumerate_reversed():
    assert suffix_max == [8, 8, 5, 5, 1]
    assert last_even == 2
    assert list(range(len(vals) - 1, -1, -1)) == [4, 3, 2, 1, 0]
    assert list(range(len(vals) - 1, 0, -1)) == [4, 3, 2, 1]
    assert list(reversed(list(enumerate("ab")))) == [(1, "b"), (0, "a")]
    try:
        reversed(enumerate(vals))
        raised = False
    except TypeError:
        raised = True
    assert raised


def brute_encode(s: str) -> str:
    out = []
    i = 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        out.append(f"{j - i}{s[i]}")
        i = j
    return "".join(out)


def brute_streak(days: list[int]) -> int:
    best = 0
    for i in range(len(days)):
        for j in range(i, len(days)):
            if all(d > 0 for d in days[i : j + 1]):
                best = max(best, j - i + 1)
    return best


def decode(s: str) -> str:
    return "".join(ch * int(k) for k, ch in re.findall(r"(\d+)(\D)", s))


def test_groupby_rle():
    assert encode("aaabccdd") == "3a1b2c2d"
    assert encode("") == ""
    assert encode("z") == "1z"
    assert encode("abab") == "1a1b1a1b"
    assert longest_streak([2, 5, -1, 3, 4, 1, 0, 6]) == 3
    assert longest_streak([]) == 0
    assert longest_streak([-1, 0]) == 0


def test_random_against_brute():
    rng = random.Random(7)
    for _ in range(300):
        s = "".join(rng.choice("ab") for _ in range(rng.randint(0, 9)))
        assert encode(s) == brute_encode(s)
        assert decode(encode(s)) == s
        days = [rng.randint(-2, 2) for _ in range(rng.randint(0, 9))]
        assert longest_streak(days) == brute_streak(days)
