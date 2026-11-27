# ---
# id: pattern.dp.bitmask-tsp
# title: Bitmask DP over subsets (shortest round trip, TSP)
# kind: pattern
# topics: [dp, bitmask, graph]
# patterns: [bitmask-dp, bit-manip]
# structures: [adjacency-matrix, matrix]
# difficulty: hard
# sources: [core]
# tags: [tsp, hamiltonian-cycle]
# complexity: {time: "O(2^n · n^2)", space: "O(2^n · n)"}
# prompt: dist is an n x n matrix (1 <= n <= 12, not necessarily symmetric) of
#   travel costs. Return the cheapest round trip that starts at city 0, visits every
#   city exactly once and comes back to 0.
# notes: dp[mask][u] is the cheapest path from 0 that has visited exactly the cities
#   in mask and stands at u. Masks only grow, so looping masks in increasing order
#   is a valid DP order. Start with dp[1][0] = 0 and close the cycle with
#   dist[u][0] at the end.
# related: [pattern.combinatorics.permutations, pattern.dp.memo-dfs]
# ---
import random
from itertools import permutations


# @type-start
def shortest_round_trip(dist: list[list[int]]) -> int:
    n = len(dist)
    dp = [[float("inf")] * n for _ in range(1 << n)]
    dp[1][0] = 0
    for mask in range(1 << n):
        for u in range(n):
            if dp[mask][u] == float("inf"):
                continue
            for v in range(n):
                if mask & (1 << v):
                    continue
                nxt = mask | (1 << v)  # @blank
                dp[nxt][v] = min(dp[nxt][v], dp[mask][u] + dist[u][v])  # @blank
    return min(dp[-1][u] + dist[u][0] for u in range(n))


# @type-end


# @tests
def brute_round_trip(dist):
    n = len(dist)
    best = float("inf")
    for order in permutations(range(1, n)):
        route = [0, *order, 0]
        best = min(best, sum(dist[a][b] for a, b in zip(route, route[1:])))
    return best


def test_four_cities():
    dist = [
        [0, 4, 9, 7],
        [4, 0, 3, 8],
        [9, 3, 0, 2],
        [7, 8, 2, 0],
    ]
    assert shortest_round_trip(dist) == 16


def test_tiny():
    assert shortest_round_trip([[0]]) == 0
    assert shortest_round_trip([[0, 3], [5, 0]]) == 8
    assert shortest_round_trip([[0, 1, 9], [9, 0, 1], [1, 9, 0]]) == 3


def test_direction_matters():
    dist = [
        [0, 1, 50],
        [50, 0, 1],
        [1, 50, 0],
    ]
    assert shortest_round_trip(dist) == 3
    flipped = [list(row) for row in zip(*dist)]
    assert shortest_round_trip(flipped) == 3


def test_matches_brute_force():
    rng = random.Random(114)
    for _ in range(200):
        n = rng.randint(1, 6)
        dist = [
            [0 if i == j else rng.randint(1, 20) for j in range(n)] for i in range(n)
        ]
        assert shortest_round_trip(dist) == brute_round_trip(dist)
