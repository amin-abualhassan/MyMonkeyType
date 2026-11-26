# ---
# id: e2e.h3
# title: Charlie e2e fixture
# kind: algorithm
# topics: [graph]
# patterns: [bfs]
# structures: [deque, graph]
# tags: [e2e-beta]
# difficulty: hard
# sources: [blind-75]
# notes: Charlie note.
# ---
from collections import deque


def bfs(graph, start):
    seen = {start}
    queue = deque([start])
    while queue:
        node = queue.popleft()
        for nxt in graph[node]:
            if nxt not in seen:
                seen.add(nxt)
                queue.append(nxt)
    return seen


# @tests
def test_bfs():
    assert bfs({1: [2], 2: [1]}, 1) == {1, 2}
