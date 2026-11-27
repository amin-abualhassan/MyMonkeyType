# ---
# id: lc.string-to-integer-atoi
# title: String to Integer (atoi)
# kind: problem
# topics: [string, parsing]
# patterns: [simulation]
# structures: [string]
# difficulty: medium
# sources: [grind-75]
# leetcode: {id: 8, slug: string-to-integer-atoi}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: Convert text to a 32-bit signed integer the way C's atoi does: skip leading
#   spaces, accept one optional '+' or '-', then read digits up to the first
#   character that isn't one. No digits means 0, and a value outside the 32-bit range
#   is clamped to the nearest end of it.
# notes: Read in strict order (spaces, one sign, digits) with a single index and stop
#   at the first character that doesn't fit. Python ints don't overflow, so clamp once
#   at the end.
# ---
import random
import re


# @prefill-start
class Solution:
    def myAtoi(self, s: str) -> int:
        # @prefill-end
        # @type-start
        i, n = 0, len(s)
        while i < n and s[i] == " ":
            i += 1
        sign = 1
        if i < n and s[i] in "+-":
            if s[i] == "-":
                sign = -1
            i += 1
        res = 0
        while i < n and s[i].isdigit():
            res = res * 10 + int(s[i])  # @blank
            i += 1
        return max(-(2**31), min(2**31 - 1, sign * res))  # @blank


# @type-end


# @tests
def brute_atoi(s):
    m = re.match(r" *([+-]?[0-9]+)", s)
    if not m:
        return 0
    return max(-(2**31), min(2**31 - 1, int(m.group(1))))


def test_examples():
    sol = Solution()
    assert sol.myAtoi("   -0042xyz") == -42
    assert sol.myAtoi("+7") == 7
    assert sol.myAtoi("12 34") == 12
    assert sol.myAtoi("3.9") == 3


def test_no_digits():
    sol = Solution()
    assert sol.myAtoi("") == 0
    assert sol.myAtoi("   ") == 0
    assert sol.myAtoi("x12") == 0
    assert sol.myAtoi("-+5") == 0
    assert sol.myAtoi(" - 5") == 0
    assert sol.myAtoi("-") == 0


def test_clamping():
    sol = Solution()
    assert sol.myAtoi("2147483647") == 2147483647
    assert sol.myAtoi(" 2147483648") == 2147483647
    assert sol.myAtoi("-2147483648") == -2147483648
    assert sol.myAtoi("-2147483649") == -2147483648
    assert sol.myAtoi("-99999999999999") == -2147483648


def test_random_against_brute():
    rng = random.Random(8)
    for _ in range(500):
        n = rng.randint(0, 14)
        s = "".join(rng.choice("  +-0123456789a.") for _ in range(n))
        if rng.random() < 0.3:
            s = " " * rng.randint(0, 2) + rng.choice("+-") + s.lstrip(" +-")
        assert Solution().myAtoi(s) == brute_atoi(s)
