# ---
# id: gotcha.defaultdict-read-inserts
# title: Reading a missing defaultdict key inserts it
# kind: gotcha
# topics: [hashing, collections, graph]
# structures: [defaultdict, adjacency-list, set]
# difficulty: easy
# sources: [core]
# tags: [defaultdict, get, membership]
# complexity: {time: "O(V + E)", space: "O(V)"}
# prompt: Write sinks(adj) that returns the nodes that are the target of some edge in
#   adj, a defaultdict(list), but have no outgoing edges, without adding keys to adj.
# notes: adj[v] on a missing key runs the factory and stores the result, so a mere
#   check grows the dict and, inside a loop over it, raises RuntimeError. Test with
#   `v in adj` or adj.get(v), which never insert.
# related: [py.hashing]
# ---
from collections import Counter, defaultdict


# @type-start
def sinks(adj: defaultdict[int, list[int]]) -> set[int]:
    res = set()
    for u in adj:
        for v in adj[u]:
            if not adj.get(v):  # @blank
                res.add(v)
    return res


# @type-end


# @tests
def build(edges: list[tuple[int, int]]) -> defaultdict[int, list[int]]:
    adj = defaultdict(list)
    for u, v in edges:
        adj[u].append(v)
    return adj


def test_sinks_without_growing_adj():
    adj = build([(1, 2), (1, 3), (3, 4)])
    assert sinks(adj) == {2, 4}
    assert sorted(adj) == [1, 3]
    assert sinks(build([(1, 2), (2, 1)])) == set()
    assert sinks(defaultdict(list)) == set()


def test_key_with_empty_list_is_a_sink():
    adj = build([(0, 1)])
    adj[1] = []
    assert sinks(adj) == {1}
    assert len(adj) == 2


def test_the_trap_it_avoids():
    adj = build([(1, 2)])
    raised = False
    try:
        for u in adj:
            for v in adj[u]:
                if not adj[v]:
                    pass
    except RuntimeError:
        raised = True
    assert raised
    count = defaultdict(int)
    if count["x"] == 0:
        pass
    assert "x" in count
    plain = Counter()
    assert plain["y"] == 0
    assert "y" not in plain
