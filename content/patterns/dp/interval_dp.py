# ---
# id: pattern.dp.interval-dp
# title: Interval DP (matrix-chain multiplication order)
# kind: pattern
# topics: [dp, matrix]
# patterns: [interval-dp, dp-2d]
# structures: [matrix, array]
# difficulty: hard
# sources: [core]
# tags: [matrix-chain, cut-stick]
# complexity: {time: "O(n^3)", space: "O(n^2)"}
# prompt: Matrix i has shape dims[i] x dims[i + 1] (len(dims) >= 1). Multiplying an
#   a x b matrix by a b x c one costs a * b * c. Return the cheapest total cost of
#   multiplying the whole chain, choosing where the brackets go.
# notes: dp[i][j] is the cheapest way to combine everything between boundaries i and
#   j; the last product splits at some k with i < k < j and costs dims[i] * dims[k] *
#   dims[j]. Fill by growing gap so both halves are ready. Cutting a stick is the
#   same loop over [0] + sorted(cuts) + [length], with cost pts[j] - pts[i].
# related: [lc.burst-balloons]
# ---
import random


# @type-start
def matrix_chain(dims: list[int]) -> int:
    n = len(dims)
    dp = [[0] * n for _ in range(n)]
    for gap in range(2, n):
        for i in range(n - gap):
            j = i + gap
            dp[i][j] = float("inf")
            for k in range(i + 1, j):
                cost = dp[i][k] + dp[k][j] + dims[i] * dims[k] * dims[j]  # @blank
                dp[i][j] = min(dp[i][j], cost)
    return dp[0][n - 1]


# @type-end


# @tests
def all_costs(dims, i, j):
    if j - i < 2:
        return [0]
    res = []
    for k in range(i + 1, j):
        for left in all_costs(dims, i, k):
            for right in all_costs(dims, k, j):
                res.append(left + right + dims[i] * dims[k] * dims[j])
    return res


def brute_matrix_chain(dims):
    return min(all_costs(dims, 0, len(dims) - 1))


def test_three_matrices():
    assert matrix_chain([6, 2, 9, 3]) == 90
    assert matrix_chain([5, 10, 3, 12, 5]) == 405


def test_edge_cases():
    assert matrix_chain([7]) == 0
    assert matrix_chain([3, 4]) == 0
    assert matrix_chain([2, 3, 4]) == 24


def test_order_matters():
    assert matrix_chain([1, 100, 1, 100]) == 200
    assert matrix_chain([100, 1, 100, 1]) == 200


def test_matches_brute_force():
    rng = random.Random(116)
    for _ in range(200):
        dims = [rng.randint(1, 12) for _ in range(rng.randint(1, 7))]
        assert matrix_chain(dims) == brute_matrix_chain(dims)
