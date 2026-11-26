# ---
# id: lc.network-delay-time
# title: Network Delay Time
# kind: problem
# topics: [graph, shortest-path]
# patterns: [shortest-path, greedy]
# structures: [heap, adjacency-list]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 743, slug: network-delay-time}
# complexity: {time: "O(E log V)", space: "O(V + E)"}
# prompt: A signal leaves node k of a directed network whose nodes are 1..n; times
#   holds edges [u, v, w], meaning the signal needs w time units to get from u to v.
#   Return how long it takes until every node has it, or -1 if some node is never
#   reached.
# notes: Dijkstra from k; the answer is the largest shortest distance, and an inf
#   left over means an unreachable node. Nodes are 1-indexed, so size dist n + 1 and
#   skip index 0.
# related: [algo.graph.dijkstra]
# ---
import heapq
from collections import defaultdict
from typing import List


# @prefill-start
class Solution:
    def networkDelayTime(self, times: List[List[int]], n: int, k: int) -> int:
        # @prefill-end
        # @type-start
        adj = defaultdict(list)
        for u, v, w in times:
            adj[u].append((v, w))
        dist = [float("inf")] * (n + 1)
        dist[k] = 0
        heap = [(0, k)]
        while heap:
            d, u = heapq.heappop(heap)
            if d > dist[u]:
                continue
            for v, w in adj[u]:
                if d + w < dist[v]:
                    dist[v] = d + w
                    heapq.heappush(heap, (dist[v], v))
        res = max(dist[1:])
        return res if res < float("inf") else -1


# @type-end


# @tests
def test_delay():
    s = Solution()
    times = [[1, 2, 7], [1, 3, 2], [3, 2, 3], [2, 4, 1]]
    assert s.networkDelayTime(times, 4, 1) == 6
    assert s.networkDelayTime(times, 4, 3) == -1
    assert s.networkDelayTime([[2, 1, 5], [2, 3, 1], [3, 1, 1]], 3, 2) == 2


def test_edges():
    s = Solution()
    assert s.networkDelayTime([], 1, 1) == 0
    assert s.networkDelayTime([[1, 2, 4]], 2, 2) == -1
    assert s.networkDelayTime([[1, 2, 1]], 3, 1) == -1
    parallel_and_cycle = [[1, 2, 5], [1, 2, 3], [2, 1, 1]]
    assert s.networkDelayTime(parallel_and_cycle, 2, 1) == 3
