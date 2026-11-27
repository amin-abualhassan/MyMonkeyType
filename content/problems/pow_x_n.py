# ---
# id: lc.powx-n
# title: Pow(x, n)
# kind: problem
# topics: [math, bit]
# patterns: [fast-power, bit-manip]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 50, slug: powx-n}
# related: [algo.math.fast-power]
# complexity: {time: "O(log n)", space: "O(1)"}
# prompt: Raise a floating-point base x to an integer power n, where n may be zero
#   or negative, using O(log |n|) multiplications instead of ** or pow.
# notes: Binary exponentiation. For a negative n switch to 1 / x and -n first; then
#   square x and halve n each round, multiplying x into res when n's low bit is 1.
# blanks: ["x = 1 / x", "n & 1", "x *= x"]
# ---
import math
import random


# @prefill-start
class Solution:
    def myPow(self, x: float, n: int) -> float:
        # @prefill-end
        # @type-start
        if n < 0:
            x = 1 / x
            n = -n
        res = 1.0
        while n:
            if n & 1:
                res *= x
            x *= x
            n >>= 1
        return res


# @type-end


# @tests
def brute_pow(x, n):
    res = 1.0
    for _ in range(abs(n)):
        res *= x
    return 1 / res if n < 0 else res


def test_my_pow():
    s = Solution()
    assert s.myPow(2.0, 10) == 1024.0
    assert s.myPow(3.0, 5) == 243.0
    assert s.myPow(2.0, -3) == 0.125
    assert math.isclose(s.myPow(1.5, 3), 3.375)


def test_zero_and_extreme_exponents():
    s = Solution()
    assert s.myPow(7.5, 0) == 1.0
    assert s.myPow(0.0, 9) == 0.0
    assert s.myPow(-2.0, 3) == -8.0
    assert s.myPow(-2.0, -2) == 0.25
    assert s.myPow(1.0, -(2**31)) == 1.0
    assert s.myPow(-1.0, -(2**31)) == 1.0
    assert s.myPow(-1.0, 2**31 - 1) == -1.0


def test_random_against_brute():
    rng = random.Random(50)
    for _ in range(400):
        x = round(rng.uniform(-3, 3), 2)
        n = rng.randint(-12, 12)
        if x == 0:
            x = 0.5
        got = Solution().myPow(x, n)
        assert math.isclose(got, brute_pow(x, n), rel_tol=1e-9, abs_tol=1e-12)
        assert math.isclose(got, x**n, rel_tol=1e-9, abs_tol=1e-12)
