# ---
# id: e2e.h4
# title: Bravo e2e fixture
# kind: algorithm
# topics: [graph]
# patterns: [dfs]
# structures: [stack]
# difficulty: hard
# sources: [custom]
# variant_of: e2e.h3
# ---
def dfs(graph, start):
    seen = set()
    stack = [start]
    while stack:
        node = stack.pop()
        if node not in seen:
            seen.add(node)
            stack.extend(graph[node])
    return seen


# @tests
def test_dfs():
    assert dfs({1: [2], 2: [1]}, 1) == {1, 2}
