# ---
# id: gotcha.recursion-limit
# title: Deep recursion hits the ~1000-frame limit
# kind: gotcha
# topics: [recursion, graph]
# patterns: [dfs]
# structures: [adjacency-list, set]
# difficulty: easy
# sources: [core]
# tags: [recursionlimit, sys]
# complexity: {time: "O(V + E)", space: "O(V)"}
# notes: CPython stops recursion at about 1000 frames (RecursionError), so a
#   recursive DFS over a long path or a skewed tree of 10^4+ nodes crashes. Raise
#   the limit with sys.setrecursionlimit, or rewrite with an explicit stack.
# items:
#   - {id: raise-limit, title: Raise the recursion limit for a recursive DFS,
#      prompt: "Raise Python's recursion limit, then count the nodes reachable from
#      start with a recursive DFS over adj (lists of neighbours, nodes 0..n-1)."}
#   - {id: explicit-stack, title: Rewrite a recursive DFS with an explicit stack,
#      difficulty: medium, patterns: [dfs, iterative-traversal],
#      structures: [adjacency-list, set, stack],
#      prompt: "Count the nodes reachable from start with an iterative DFS over adj
#      (lists of neighbours, nodes 0..n-1), so no depth can overflow the stack."}
# ---
import sys

# @item raise-limit
sys.setrecursionlimit(10**5)


def count_recursive(adj: list[list[int]], start: int) -> int:
    seen = set()

    def dfs(u: int) -> None:
        seen.add(u)
        for v in adj[u]:
            if v not in seen:
                dfs(v)

    dfs(start)
    return len(seen)


# @item explicit-stack
def count_iterative(adj: list[list[int]], start: int) -> int:
    seen = {start}
    stack = [start]
    while stack:
        u = stack.pop()
        for v in adj[u]:
            if v not in seen:
                seen.add(v)
                stack.append(v)
    return len(seen)


# @tests
def path_graph(n: int) -> list[list[int]]:
    return [[i + 1] for i in range(n - 1)] + [[]]


def test_both_handle_a_deep_path():
    adj = path_graph(20_000)
    assert count_recursive(adj, 0) == 20_000
    assert count_iterative(adj, 0) == 20_000
    assert count_iterative(adj, 19_999) == 1


def test_small_graphs_with_cycles_and_islands():
    adj = [[1], [2], [0], [4], []]
    assert count_recursive(adj, 0) == 3
    assert count_iterative(adj, 0) == 3
    assert count_iterative(adj, 3) == 2
    assert count_iterative([[]], 0) == 1


def test_the_trap_it_avoids():
    old = sys.getrecursionlimit()
    sys.setrecursionlimit(1000)
    raised = False
    try:
        count_recursive(path_graph(5_000), 0)
    except RecursionError:
        raised = True
    finally:
        sys.setrecursionlimit(old)
    assert raised
    assert count_iterative(path_graph(5_000), 0) == 5_000
