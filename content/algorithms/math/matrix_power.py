# ---
# id: algo.math.matrix-power
# title: Matrix exponentiation (linear recurrence mod m)
# kind: algorithm
# topics: [math, matrix, dp]
# patterns: [matrix-exponentiation, fast-power]
# structures: [matrix]
# difficulty: hard
# sources: [core]
# complexity: {time: "O(k^3 log n)", space: "O(k^2)"}
# prompt: A sequence starts with first[0..k-1] and continues with a[i] = coeffs[0] *
#   a[i - 1] + ... + coeffs[k - 1] * a[i - k]. Return a[n] % mod for a huge n
#   (mod >= 2), e.g. Fibonacci with coeffs [1, 1] and first [0, 1].
# notes: The state [a[i], a[i - 1], ..., a[i - k + 1]] times the companion matrix
#   (coeffs on the first row, a shifted identity below) gives the next state. Raise
#   it to n - k + 1 by squaring, starting from the identity, and reduce mod after
#   every product.
# related: [algo.math.fast-power]
# ---
import random


# @type-start
def mat_mult(a: list[list[int]], b: list[list[int]], mod: int) -> list[list[int]]:
    n = len(a)
    res = [[0] * n for _ in range(n)]
    for i in range(n):
        for k in range(n):
            for j in range(n):
                res[i][j] = (res[i][j] + a[i][k] * b[k][j]) % mod  # @blank
    return res


def mat_pow(m: list[list[int]], exp: int, mod: int) -> list[list[int]]:
    n = len(m)
    res = [[int(i == j) for j in range(n)] for i in range(n)]
    while exp > 0:
        if exp & 1:
            res = mat_mult(res, m, mod)
        m = mat_mult(m, m, mod)
        exp >>= 1
    return res


def linear_recurrence(coeffs: list[int], first: list[int], n: int, mod: int) -> int:
    k = len(coeffs)
    if n < k:
        return first[n] % mod
    m = [coeffs] + [[int(j == i) for j in range(k)] for i in range(k - 1)]  # @blank
    p = mat_pow(m, n - k + 1, mod)
    return sum(p[0][j] * first[k - 1 - j] for j in range(k)) % mod


# @type-end


# @tests
def brute_recurrence(coeffs, first, n, mod):
    a = list(first)
    while len(a) <= n:
        a.append(sum(c * a[-1 - j] for j, c in enumerate(coeffs)))
    return a[n] % mod


def test_fibonacci():
    mod = 1_000_000_007
    fib = [linear_recurrence([1, 1], [0, 1], n, mod) for n in range(10)]
    assert fib == [0, 1, 1, 2, 3, 5, 8, 13, 21, 34]
    assert linear_recurrence([1, 1], [0, 1], 90, 10**30) == 2880067194370816120
    assert linear_recurrence([1, 1], [0, 1], 10**18, mod) == 209783453


def test_mat_pow():
    assert mat_pow([[2, 0], [0, 3]], 5, 1000) == [[32, 0], [0, 243]]
    assert mat_pow([[5, 7], [1, 2]], 0, 10) == [[1, 0], [0, 1]]
    assert mat_pow([[4]], 3, 10) == [[4]]


def test_order_one_and_three():
    assert linear_recurrence([3], [2], 4, 10**9) == 162
    tribonacci = [linear_recurrence([1, 1, 1], [0, 0, 1], n, 997) for n in range(8)]
    assert tribonacci == [0, 0, 1, 1, 2, 4, 7, 13]


def test_matches_brute_force():
    rng = random.Random(111)
    for _ in range(300):
        k = rng.randint(1, 3)
        coeffs = [rng.randint(-3, 5) for _ in range(k)]
        first = [rng.randint(-5, 9) for _ in range(k)]
        n = rng.randint(0, 40)
        mod = rng.randint(2, 1000)
        expected = brute_recurrence(coeffs, first, n, mod)
        assert linear_recurrence(coeffs, first, n, mod) == expected
