# ---
# id: drill.graphs
# title: Graphs
# kind: drill
# topics: [graph, grid, connectivity, union-find, topological-order, shortest-path]
# patterns: [bfs, dfs, union-find, topo-sort, shortest-path]
# structures: [adjacency-list, edge-list, defaultdict, deque, heap, grid, union-find]
# difficulty: medium
# notes: Graph skeletons to write without thinking. Adjacency lists, BFS and DFS,
#   the grid as a graph, union-find, Kahn's order and Dijkstra's heap loop.
# items:
#   - id: adj-undirected
#     title: Undirected adjacency list from edges
#     drill_type: write
#     difficulty: easy
#     prompt: Build the undirected adjacency list `adj` from `edges` with
#       `defaultdict(list)`.
#     check: "isinstance(adj, defaultdict) and adj == {0: [1, 2], 1: [0, 2], 2: [1,
#       0, 3], 3: [2]}"
#     notes: Two appends per edge, one each way. A node with no edges never gets a
#       key, so loop over `range(n)` when isolated nodes matter.
#     tags: [build]
#   - id: adj-directed-indegree
#     title: Directed adjacency list and in-degrees
#     drill_type: write
#     difficulty: easy
#     prompt: In one pass over `edges` (each pair is an edge from u to v), build the
#       directed adjacency list `adj` with `defaultdict(list)` and the in-degree list
#       `indeg` of length `n`.
#     check: "isinstance(adj, defaultdict) and adj == {0: [1, 2], 1: [3], 2: [3]}
#       and indeg == [0, 1, 1, 2]"
#     notes: In-degree counts the arrows coming in, so it is indexed by `v`. Kahn's
#       algorithm starts from the nodes whose count is 0.
#     tags: [build]
#   - id: defaultdict-read-inserts
#     title: Reading a missing key of a defaultdict
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       adj = defaultdict(list)
#       adj[0].append(1)
#       for nei in adj[1]:
#           print(nei)
#       list(adj)
#       ```
#     expect: "[0, 1]"
#     notes: Looking up a missing key inserts an empty list, so looping over a sink's
#       neighbours adds it to `adj`. Peek with `x in adj` or `adj.get(x, [])`.
#     tags: [gotcha]
#   - id: bfs-order
#     title: BFS with a deque, marking on enqueue
#     drill_type: write
#     difficulty: medium
#     prompt: Write `bfs(adj, start)` returning the nodes in visit order, with a
#       `deque` and a `seen` set, marking each node as seen when it is enqueued.
#     check: "bfs(adj, 0) == [0, 1, 2, 3] and bfs(adj, 1) == [1, 3, 0, 2] and
#       bfs(adj, 2) == [2, 3, 0, 1] and bfs({7: []}, 7) == [7]"
#     notes: Marking on enqueue puts each node in the queue at most once; marking on
#       dequeue lets a node be queued twice. O(V + E).
#     tags: [bfs]
#   - id: bfs-distances
#     title: BFS distances (unweighted shortest paths)
#     drill_type: write
#     difficulty: medium
#     prompt: Write `distances(adj, start)` returning a dict of the fewest edges from
#       `start` to every reachable node, by BFS, using the dict itself as the seen
#       set.
#     check: "distances(adj, 0) == {0: 0, 1: 1, 2: 1, 4: 2, 3: 2} and
#       distances(adj, 2) == {2: 0, 3: 1, 4: 2} and distances(adj, 4) == {4: 0} and
#       distances({0: [1], 1: [0]}, 1) == {1: 0, 0: 1}"
#     notes: In an unweighted graph BFS first reaches a node along a shortest path,
#       so its distance is set once, when it is enqueued.
#     tags: [bfs]
#   - id: dfs-recursive
#     title: DFS, recursive
#     drill_type: write
#     difficulty: easy
#     prompt: Write `dfs(node)` that adds every node reachable from `node` to the set
#       `seen`, recursively.
#     check: dfs(3) is None and seen == {3, 4} and dfs(0) is None and seen == {0, 1,
#       2, 3, 4} and dfs(5) is None and seen == {0, 1, 2, 3, 4, 5}
#     notes: Mark the node before visiting its neighbours or a cycle recurses
#       forever. O(V + E), recursion depth up to V.
#     tags: [dfs]
#   - id: dfs-iterative
#     title: DFS, iterative with a stack
#     drill_type: translate
#     difficulty: medium
#     prompt: |-
#       Rewrite `reachable` iteratively with a stack instead of the inner recursive
#       `dfs`.
#       ```python
#       def reachable(start):
#           seen = set()
#
#           def dfs(node):
#               seen.add(node)
#               for nei in adj[node]:
#                   if nei not in seen:
#                       dfs(nei)
#
#           dfs(start)
#           return seen
#       ```
#     check: reachable(4) == {3, 4} and reachable(0) == {0, 1, 2} and reachable(5) ==
#       {5}
#     notes: A list used as a stack (`append`, `pop`) replaces the call stack, so a
#       long path can't hit the recursion limit.
#     tags: [dfs]
#   - id: count-components
#     title: Count connected components
#     drill_type: write
#     difficulty: easy
#     prompt: Using `dfs`, count the connected components of the `n` nodes into
#       `components` by starting a search from every node not yet in `seen`.
#     check: components == 3 and seen == {0, 1, 2, 3, 4, 5}
#     notes: Each search from an unseen node covers one whole component, so the
#       number of searches started is the answer. O(V + E).
#     tags: [dfs, connectivity]
#   - id: grid-bfs
#     title: The grid as a graph (BFS over cells)
#     drill_type: write
#     difficulty: medium
#     prompt: Write `region_size(sr, sc)` returning how many 1-cells are connected to
#       the 1-cell (sr, sc) up, down, left or right, by BFS over `grid` with a `seen`
#       set of (r, c) pairs.
#     check: region_size(1, 3) == 2 and region_size(0, 0) == 5 and region_size(2, 0)
#       == 5 and region_size(1, 1) == 5
#     notes: Cells are nodes and the in-bounds neighbours are edges. Check the bounds
#       before indexing `grid`.
#     tags: [bfs, grid]
#   - id: grid-bounds
#     title: Bounds check on grid neighbours
#     drill_type: fix
#     difficulty: hard
#     prompt: |-
#       `land_neighbors(r, c)` should count the 1-cells next to (r, c), but at
#       (0, 0) it counts cells from the far side of the grid. Fix it.
#       ```python
#       def land_neighbors(r, c):
#           res = 0
#           for dr, dc in dirs:
#               nr, nc = r + dr, c + dc
#               if nr < rows and nc < cols and grid[nr][nc] == 1:
#                   res += 1
#           return res
#       ```
#     check: "[land_neighbors(r, c) for r, c in [(0, 0), (1, 1), (2, 2), (2, 0), (0,
#       2), (1, 0)]] == [1, 2, 1, 0, 2, 3]"
#     notes: Python reads `grid[-1]` as the last row instead of failing, so test
#       `0 <= nr` and `0 <= nc` before indexing.
#     tags: [grid, gotcha]
#   - id: uf-find
#     title: Union-find find with path compression
#     drill_type: write
#     difficulty: medium
#     prompt: Write `find(x)` returning the root of `x` in the union-find list
#       `parent`, recursively, pointing every node on the way straight at the root
#       (path compression).
#     check: find(3) == 0 and parent == [0, 0, 0, 0, 4] and find(4) == 4 and find(0)
#       == 0
#     notes: After one find every node on the path points at the root, so later
#       finds are close to O(1).
#     tags: [union-find]
#   - id: uf-union
#     title: Union-find union links roots
#     drill_type: fix
#     difficulty: hard
#     prompt: |-
#       After `union(0, 1)`, `union(2, 3)` and `union(0, 2)`, nodes 1 and 3 should
#       be in one set, but they aren't. Fix `union`.
#       ```python
#       def union(a, b):
#           ra, rb = find(a), find(b)
#           if ra == rb:
#               return False
#           parent[a] = rb
#           return True
#       ```
#     check: union(0, 1) and union(2, 3) and union(0, 2) and not union(1, 3) and
#       find(1) == find(3) and find(4) == 4 and find(0) != find(4)
#     notes: Link the roots, not the nodes. Re-pointing `a` alone leaves the rest of
#       its old set behind.
#     tags: [union-find]
#   - id: kahn-topo
#     title: Kahn's topological sort
#     drill_type: write
#     difficulty: hard
#     prompt: Write `topo_order(n, adj, indeg)` with Kahn's algorithm, a `deque`
#       seeded with the in-degree-0 nodes, returning the order, or [] when a cycle
#       stops it early.
#     check: "topo_order(n, adj, indeg) == [0, 1, 2, 3, 4] and
#       topo_order(3, {0: [], 1: [0], 2: [1]}, [1, 1, 0]) == [2, 1, 0] and
#       topo_order(3, {0: [1], 1: [2], 2: [1]}, [0, 2, 1]) == [] and
#       topo_order(1, {0: []}, [0]) == [0]"
#     notes: A node is popped once all its prerequisites are done. If fewer than n
#       nodes come out, the rest sit on a cycle. O(V + E).
#     tags: [topo-sort]
#   - id: dijkstra
#     title: Dijkstra's heap loop
#     drill_type: write
#     difficulty: hard
#     prompt: Write `dijkstra(n, adj, src)` returning the list of shortest distances
#       from `src` (adj maps a node to (neighbour, weight) pairs), with a heap of
#       (distance, node) and skipping stale entries.
#     check: dijkstra(4, adj, 0) == [0, 3, 1, 4] and dijkstra(4, adj, 2) ==
#       [float('inf'), 2, 0, 3] and dijkstra(4, adj, 3) == [float('inf'), 2,
#       float('inf'), 0]
#     notes: A node can sit in the heap several times; the `d > dist[u]` test drops
#       the out-of-date copies. O((V + E) log V).
#     tags: [shortest-path, heap]
# ---
import heapq
from collections import defaultdict, deque

# @item adj-undirected
# @setup
edges = [[0, 1], [1, 2], [2, 0], [2, 3]]
# @answer
adj = defaultdict(list)
for u, v in edges:
    adj[u].append(v)
    adj[v].append(u)

# @item adj-directed-indegree
# @setup
n = 4
edges = [[0, 1], [0, 2], [1, 3], [2, 3]]
# @answer
adj = defaultdict(list)
indeg = [0] * n
for u, v in edges:
    adj[u].append(v)
    indeg[v] += 1

# @item defaultdict-read-inserts
[0, 1]

# @item bfs-order
# @setup
adj = {0: [1, 2], 1: [3], 2: [3], 3: [0]}


# @answer
def bfs(adj, start):
    res = []
    seen = {start}
    q = deque([start])
    while q:
        node = q.popleft()
        res.append(node)
        for nei in adj[node]:
            if nei not in seen:
                seen.add(nei)
                q.append(nei)
    return res


# @item bfs-distances
# @setup
adj = {0: [1, 2], 1: [4], 2: [3], 3: [4], 4: []}


# @answer
def distances(adj, start):
    dist = {start: 0}
    q = deque([start])
    while q:
        node = q.popleft()
        for nei in adj[node]:
            if nei not in dist:
                dist[nei] = dist[node] + 1
                q.append(nei)
    return dist


# @item dfs-recursive
# @setup
adj = {0: [1], 1: [0, 2], 2: [1], 3: [4], 4: [3], 5: []}
seen = set()


# @answer
def dfs(node):
    seen.add(node)
    for nei in adj[node]:
        if nei not in seen:
            dfs(nei)


# @item dfs-iterative
# @setup
adj = {0: [1], 1: [0, 2], 2: [1], 3: [4], 4: [3], 5: []}


# @answer
def reachable(start):
    seen = {start}
    stack = [start]
    while stack:
        node = stack.pop()
        for nei in adj[node]:
            if nei not in seen:
                seen.add(nei)
                stack.append(nei)
    return seen


# @alt
def reachable(start):
    seen = set()
    stack = [start]
    while stack:
        node = stack.pop()
        if node in seen:
            continue
        seen.add(node)
        for nei in adj[node]:
            if nei not in seen:
                stack.append(nei)
    return seen


# @item count-components
# @setup
n = 6
adj = {0: [1], 1: [0, 2], 2: [1], 3: [4], 4: [3], 5: []}
seen = set()


def dfs(node):
    seen.add(node)
    for nei in adj[node]:
        if nei not in seen:
            dfs(nei)


# @answer
components = 0
for node in range(n):
    if node not in seen:
        dfs(node)
        components += 1

# @item grid-bfs
# @setup
grid = [
    [1, 1, 0, 0],
    [0, 1, 0, 1],
    [1, 1, 0, 1],
]
rows, cols = len(grid), len(grid[0])
dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]


# @answer
def region_size(sr, sc):
    seen = {(sr, sc)}
    q = deque([(sr, sc)])
    while q:
        r, c = q.popleft()
        for dr, dc in dirs:
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and (nr, nc) not in seen:
                if grid[nr][nc] == 1:
                    seen.add((nr, nc))
                    q.append((nr, nc))
    return len(seen)


# @item grid-bounds
# @setup
grid = [
    [1, 1, 0],
    [0, 1, 1],
    [1, 0, 1],
]
rows, cols = len(grid), len(grid[0])
dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]


# @answer
def land_neighbors(r, c):
    res = 0
    for dr, dc in dirs:
        nr, nc = r + dr, c + dc
        if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1:
            res += 1
    return res


# @item uf-find
# @setup
parent = [0, 0, 1, 2, 4]


# @answer
def find(x):
    if parent[x] != x:
        parent[x] = find(parent[x])
    return parent[x]


# @item uf-union
# @setup
parent = list(range(5))


def find(x):
    if parent[x] != x:
        parent[x] = find(parent[x])
    return parent[x]


# @answer
def union(a, b):
    ra, rb = find(a), find(b)
    if ra == rb:
        return False
    parent[ra] = rb
    return True


# @alt
def union(a, b):
    ra, rb = find(a), find(b)
    if ra == rb:
        return False
    parent[rb] = ra
    return True


# @item kahn-topo
# @setup
n = 5
adj = {0: [2], 1: [2], 2: [3, 4], 3: [], 4: []}
indeg = [0, 0, 2, 1, 1]


# @answer
def topo_order(n, adj, indeg):
    q = deque([u for u in range(n) if indeg[u] == 0])
    res = []
    while q:
        u = q.popleft()
        res.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return res if len(res) == n else []


# @item dijkstra
# @setup
adj = {0: [(1, 4), (2, 1)], 1: [(3, 1)], 2: [(1, 2), (3, 5)], 3: [(1, 2)]}


# @answer
def dijkstra(n, adj, src):
    dist = [float("inf")] * n
    dist[src] = 0
    heap = [(0, src)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (dist[v], v))
    return dist


# @tests
