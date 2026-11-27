# ---
# id: lc.reconstruct-itinerary
# title: Reconstruct Itinerary
# kind: problem
# topics: [graph, sorting]
# patterns: [eulerian-path, dfs]
# structures: [adjacency-list, defaultdict]
# difficulty: hard
# sources: [neetcode-150]
# leetcode: {id: 332, slug: reconstruct-itinerary}
# complexity: {time: "O(E log E)", space: "O(E)"}
# prompt: Each ticket [from, to] is one flight between two airport codes. Starting at
#   JFK, chain all the tickets into one trip that uses every ticket exactly once (one
#   always exists). If several trips work, return the one whose list of airports
#   comes first in lexicographic order.
# notes: Hierholzer's algorithm. Sort tickets in reverse so pop() hands out the
#   smallest destination, DFS until an airport has no tickets left, then append it.
#   The reversed post-order is the trip; a dead end taken early simply lands at the
#   end.
# ---
import random
from collections import defaultdict
from itertools import permutations
from typing import List


# @prefill-start
class Solution:
    def findItinerary(self, tickets: List[List[str]]) -> List[str]:
        # @prefill-end
        # @type-start
        adj = defaultdict(list)
        for src, dst in sorted(tickets, reverse=True):  # @blank
            adj[src].append(dst)
        res = []

        def dfs(airport: str) -> None:
            while adj[airport]:
                dfs(adj[airport].pop())
            res.append(airport)  # @blank

        dfs("JFK")
        return res[::-1]


# @type-end


# @tests
def brute_itinerary(tickets):
    best = None
    for order in permutations(tickets):
        trip = ["JFK"]
        for src, dst in order:
            if src != trip[-1]:
                break
            trip.append(dst)
        else:
            if best is None or trip < best:
                best = trip
    return best


def random_tickets(rng):
    airports = ["JFK", "BOS", "DEN", "ORD"]
    trip = ["JFK"]
    for _ in range(rng.randint(1, 6)):
        trip.append(rng.choice([a for a in airports if a != trip[-1]]))
    tickets = [[a, b] for a, b in zip(trip, trip[1:])]
    rng.shuffle(tickets)
    return tickets


def test_find_itinerary():
    s = Solution()
    tickets = [["JFK", "SEA"], ["SEA", "BOS"], ["BOS", "JFK"], ["JFK", "MIA"]]
    assert s.findItinerary(tickets) == ["JFK", "SEA", "BOS", "JFK", "MIA"]
    assert s.findItinerary([["BOS", "DEN"], ["JFK", "BOS"]]) == ["JFK", "BOS", "DEN"]
    tickets = [["JFK", "ATL"], ["ATL", "JFK"], ["JFK", "ORD"], ["ORD", "JFK"]]
    assert s.findItinerary(tickets) == ["JFK", "ATL", "JFK", "ORD", "JFK"]


def test_dead_end_and_repeats():
    s = Solution()
    tickets = [["JFK", "AUS"], ["JFK", "DEN"], ["DEN", "JFK"]]
    assert s.findItinerary(tickets) == ["JFK", "DEN", "JFK", "AUS"]
    tickets = [["JFK", "LAX"], ["LAX", "JFK"], ["JFK", "LAX"]]
    assert s.findItinerary(tickets) == ["JFK", "LAX", "JFK", "LAX"]
    assert s.findItinerary([["JFK", "SFO"]]) == ["JFK", "SFO"]


def test_random_against_brute():
    rng = random.Random(332)
    for _ in range(250):
        tickets = random_tickets(rng)
        expected = brute_itinerary(tickets)
        assert Solution().findItinerary([t[:] for t in tickets]) == expected
