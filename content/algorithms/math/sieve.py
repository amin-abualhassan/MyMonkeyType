# ---
# id: algo.math.sieve
# title: Sieve of Eratosthenes
# kind: algorithm
# topics: [math, number-theory]
# patterns: [sieve]
# structures: [array]
# difficulty: easy
# sources: [core]
# complexity: {time: "O(n log log n)", space: "O(n)"}
# prompt: Return all primes less than or equal to n, in increasing order.
# notes: Only sieve with i up to sqrt(n), and start crossing out at i * i; every
#   smaller multiple was already crossed out by a smaller prime.
# ---


# @type-start
def sieve(n: int) -> list[int]:
    if n < 2:
        return []
    is_prime = [True] * (n + 1)
    is_prime[0] = is_prime[1] = False
    for i in range(2, int(n**0.5) + 1):
        if is_prime[i]:
            for j in range(i * i, n + 1, i):
                is_prime[j] = False
    return [i for i in range(n + 1) if is_prime[i]]


# @type-end


# @tests
def is_prime_naive(x):
    return x >= 2 and all(x % d for d in range(2, x))


def test_small():
    assert sieve(30) == [2, 3, 5, 7, 11, 13, 17, 19, 23, 29]
    assert sieve(2) == [2]
    assert sieve(1) == []
    assert sieve(0) == []


def test_inclusive_square_bound():
    assert sieve(49)[-1] == 47
    assert 49 not in sieve(49)
    assert sieve(121)[-3:] == [107, 109, 113]


def test_matches_naive():
    assert sieve(500) == [x for x in range(501) if is_prime_naive(x)]
    assert len(sieve(10000)) == 1229
