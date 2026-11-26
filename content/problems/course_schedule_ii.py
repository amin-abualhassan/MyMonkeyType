# ---
# id: lc.course-schedule-ii
# title: Course Schedule II
# kind: problem
# topics: [graph, topological-order]
# patterns: [topo-sort, bfs]
# structures: [adjacency-list, deque]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 210, slug: course-schedule-ii}
# complexity: {time: "O(V + E)", space: "O(V + E)"}
# prompt: Courses are numbered 0..numCourses-1, and a pair [a, b] says course b has
#   to be done before course a. Return any order in which every course can be taken,
#   or an empty list when circular requirements make that impossible.
# notes: Kahn's algorithm. Edges point prerequisite -> course; start from every course
#   with in-degree 0. If fewer than numCourses come out of the queue, a cycle blocks
#   the rest.
# ---
from collections import defaultdict, deque
from typing import List


# @prefill-start
class Solution:
    def findOrder(self, numCourses: int, prerequisites: List[List[int]]) -> List[int]:
        # @prefill-end
        # @type-start
        adj = defaultdict(list)
        indegree = [0] * numCourses
        for crs, pre in prerequisites:
            adj[pre].append(crs)
            indegree[crs] += 1
        q = deque(i for i in range(numCourses) if indegree[i] == 0)
        res = []
        while q:
            u = q.popleft()
            res.append(u)
            for v in adj[u]:
                indegree[v] -= 1
                if indegree[v] == 0:
                    q.append(v)
        return res if len(res) == numCourses else []


# @type-end


# @tests
def is_valid_order(n, prerequisites, order):
    if sorted(order) != list(range(n)):
        return False
    pos = {crs: i for i, crs in enumerate(order)}
    return all(pos[pre] < pos[crs] for crs, pre in prerequisites)


def test_chain_has_one_order():
    s = Solution()
    assert s.findOrder(3, [[2, 1], [1, 0]]) == [0, 1, 2]
    assert s.findOrder(1, []) == [0]


def test_any_valid_order():
    s = Solution()
    pre = [[3, 0], [3, 1], [4, 3], [5, 3], [5, 2]]
    assert is_valid_order(6, pre, s.findOrder(6, pre))
    assert is_valid_order(4, [], s.findOrder(4, []))
    duplicate_edges = [[1, 0], [1, 0], [2, 1]]
    assert s.findOrder(3, duplicate_edges) == [0, 1, 2]


def test_cycles_make_it_impossible():
    s = Solution()
    assert s.findOrder(2, [[0, 1], [1, 0]]) == []
    assert s.findOrder(3, [[0, 0]]) == []
    assert s.findOrder(5, [[1, 0], [2, 1], [3, 2], [1, 3], [4, 0]]) == []
