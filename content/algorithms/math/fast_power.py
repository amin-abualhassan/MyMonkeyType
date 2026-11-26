# ---
# id: algo.math.fast-power
# title: Fast power (binary exponentiation, mod m)
# kind: algorithm
# topics: [math, number-theory, bit]
# patterns: [fast-power, bit-manip]
# difficulty: easy
# sources: [core]
# complexity: {time: "O(log exp)", space: "O(1)"}
# prompt: Compute base ** exp % mod for exp >= 0 and mod >= 2 in O(log exp)
#   multiplications, without the built-in three-argument pow.
# notes: Walk the bits of exp from low to high; square base every step and multiply
#   it into res when the low bit is 1. Reduce mod after every multiplication.
# ---
import random


# @type-start
def fast_pow(base: int, exp: int, mod: int) -> int:
    res = 1
    base %= mod
    while exp > 0:
        if exp & 1:
            res = res * base % mod
        base = base * base % mod
        exp >>= 1
    return res


# @type-end


# @tests
def test_fast_pow():
    assert fast_pow(2, 10, 1000) == 24
    assert fast_pow(3, 0, 7) == 1
    assert fast_pow(7, 1, 5) == 2


def test_large_and_negative_base():
    mod = 1_000_000_007
    assert fast_pow(2, 10**18, mod) == pow(2, 10**18, mod)
    assert fast_pow(-3, 5, 7) == pow(-3, 5, 7)
    assert fast_pow(0, 5, 13) == 0


def test_matches_builtin():
    rng = random.Random(2)
    for _ in range(300):
        base = rng.randint(-100, 100)
        exp = rng.randint(0, 200)
        mod = rng.randint(2, 1000)
        assert fast_pow(base, exp, mod) == pow(base, exp, mod)
