# ---
# id: lc.course-schedule
# title: Course Schedule
# kind: problem
# topics: [graph, topological-order, cycle, recursion]
# patterns: [dfs, topo-sort]
# structures: [adjacency-list, edge-list]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 207, slug: course-schedule}
# complexity: {time: "O(V + E)", space: "O(V + E)"}
# prompt: Courses are numbered 0..numCourses-1, and a pair [a, b] says course b has to
#   be done before course a. Decide whether all the courses can be completed, which
#   fails only when the requirements loop back on themselves.
# notes: Only a cycle blocks the schedule. DFS with three colours: 1 means on the
#   current path, so reaching a 1 again closes a cycle; 2 means already proven fine,
#   which keeps the whole search O(V + E).
# related: [lc.course-schedule-ii, algo.graph.cycle-directed]
# ---
import random
from collections import defaultdict
from typing import List


# @prefill-start
class Solution:
    def canFinish(self, numCourses: int, prerequisites: List[List[int]]) -> bool:
        # @prefill-end
        # @type-start
        adj = defaultdict(list)
        for crs, pre in prerequisites:
            adj[crs].append(pre)
        color = [0] * numCourses

        def dfs(crs: int) -> bool:
            if color[crs] == 1:  # @blank
                return False
            if color[crs] == 2:
                return True
            color[crs] = 1
            for pre in adj[crs]:
                if not dfs(pre):
                    return False
            color[crs] = 2  # @blank
            return True

        return all(dfs(crs) for crs in range(numCourses))


# @type-end


# @tests
def brute_can_finish(n, prerequisites):
    reach = [[False] * n for _ in range(n)]
    for crs, pre in prerequisites:
        reach[pre][crs] = True
    for k in range(n):
        for i in range(n):
            for j in range(n):
                if reach[i][k] and reach[k][j]:
                    reach[i][j] = True
    return not any(reach[i][i] for i in range(n))


def test_possible():
    s = Solution()
    assert s.canFinish(1, []) is True
    assert s.canFinish(4, [[1, 0], [2, 1], [3, 2]]) is True
    diamond = [[1, 0], [2, 0], [3, 1], [3, 2]]
    assert s.canFinish(4, diamond) is True
    assert s.canFinish(3, [[1, 0], [1, 0]]) is True


def test_cycles_block():
    s = Solution()
    assert s.canFinish(2, [[0, 1], [1, 0]]) is False
    assert s.canFinish(2, [[1, 1]]) is False
    assert s.canFinish(6, [[1, 0], [3, 2], [4, 3], [2, 4], [5, 0]]) is False


def test_random_against_brute():
    rng = random.Random(207)
    for _ in range(400):
        n = rng.randint(1, 6)
        order = list(range(n))
        rng.shuffle(order)
        acyclic = rng.random() < 0.5
        prerequisites = []
        for _ in range(rng.randint(0, 8)):
            a, b = rng.randrange(n), rng.randrange(n)
            if acyclic and order.index(b) >= order.index(a):
                continue
            prerequisites.append([a, b])
        expected = brute_can_finish(n, prerequisites)
        assert Solution().canFinish(n, prerequisites) is expected
