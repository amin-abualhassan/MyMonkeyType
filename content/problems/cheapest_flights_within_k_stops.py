# ---
# id: lc.cheapest-flights-within-k-stops
# title: Cheapest Flights Within K Stops
# kind: problem
# topics: [graph, shortest-path]
# patterns: [relaxation, shortest-path]
# structures: [edge-list, array]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 787, slug: cheapest-flights-within-k-stops}
# complexity: {time: "O(k * E)", space: "O(n)"}
# prompt: There are n cities 0..n-1 and one-way flights [from, to, price]. Return the
#   cheapest total price to fly from src to dst with at most k stops in between (so at
#   most k + 1 flights), or -1 if no such trip exists.
# notes: Bellman-Ford capped at k + 1 rounds. Relax from a copy of the previous round
#   so one round can never chain two flights; plain Dijkstra fails because the
#   cheapest path may use too many stops.
# related: [algo.graph.bellman-ford]
# ---
from typing import List


# @prefill-start
class Solution:
    def findCheapestPrice(
        self, n: int, flights: List[List[int]], src: int, dst: int, k: int
    ) -> int:
        # @prefill-end
        # @type-start
        dist = [float("inf")] * n
        dist[src] = 0
        for _ in range(k + 1):
            tmp = dist.copy()
            for u, v, w in flights:
                if dist[u] + w < tmp[v]:
                    tmp[v] = dist[u] + w
            dist = tmp
        return dist[dst] if dist[dst] < float("inf") else -1


# @type-end


# @tests
def test_stop_limit_changes_the_answer():
    s = Solution()
    flights = [[0, 1, 50], [1, 2, 50], [2, 3, 50], [0, 3, 400], [0, 2, 180]]
    assert s.findCheapestPrice(4, flights, 0, 3, 2) == 150
    assert s.findCheapestPrice(4, flights, 0, 3, 1) == 230
    assert s.findCheapestPrice(4, flights, 0, 3, 0) == 400


def test_no_trip():
    s = Solution()
    assert s.findCheapestPrice(3, [[0, 1, 10]], 0, 2, 5) == -1
    assert s.findCheapestPrice(3, [[1, 0, 10], [2, 1, 10]], 0, 2, 5) == -1
    chain = [[0, 1, 1], [1, 2, 1], [2, 3, 1]]
    assert s.findCheapestPrice(4, chain, 0, 3, 1) == -1


def test_one_flight_per_round():
    s = Solution()
    assert s.findCheapestPrice(3, [[0, 1, 1], [1, 2, 1]], 0, 2, 0) == -1
    assert s.findCheapestPrice(3, [[0, 1, 1], [1, 2, 1], [0, 2, 9]], 0, 2, 0) == 9
    assert s.findCheapestPrice(3, [[0, 1, 1], [1, 2, 1], [0, 2, 9]], 0, 2, 1) == 2
