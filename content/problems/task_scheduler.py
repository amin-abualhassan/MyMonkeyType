# ---
# id: lc.task-scheduler
# title: Task Scheduler
# kind: problem
# topics: [heap, greedy, queue, simulation]
# patterns: [greedy, simulation, counting]
# structures: [heap, deque, counter]
# difficulty: medium
# sources: [neetcode-150, grind-75]
# leetcode: {id: 621, slug: task-scheduler}
# complexity: {time: "O(T log 26), T = the answer", space: "O(26)"}
# prompt: A CPU spends each time unit running one task or idling. Tasks are capital
#   letters, and between two runs of the same letter at least n other time units must
#   pass. Tasks may run in any order; what is the fewest time units that finishes them
#   all?
# notes: Greedy: always run the available task with the most copies left. A max-heap
#   holds ready counts, a queue holds (count, time it is ready again) for cooling
#   tasks. Closed form: max(len(tasks), (top - 1) * (n + 1) + ties at top).
# blanks: ["q.append((c, time + n))", "q[0][1] == time"]
# ---
import heapq
import random
from collections import Counter, deque
from functools import cache
from typing import List


# @prefill-start
class Solution:
    def leastInterval(self, tasks: List[str], n: int) -> int:
        # @prefill-end
        # @type-start
        count = Counter(tasks)
        heap = [-c for c in count.values()]
        heapq.heapify(heap)
        q = deque()
        time = 0
        while heap or q:
            time += 1
            if heap:
                c = heapq.heappop(heap) + 1
                if c:
                    q.append((c, time + n))
            if q and q[0][1] == time:
                heapq.heappush(heap, q.popleft()[0])
        return time


# @type-end


# @tests
def test_schedules():
    s = Solution()
    assert s.leastInterval(["X", "X", "X", "Y", "Y", "Y"], 2) == 8
    assert s.leastInterval(["X", "X", "X", "Y", "Z", "W"], 1) == 6
    assert s.leastInterval(["P", "P", "P", "P", "Q"], 3) == 13
    assert s.leastInterval(list("AAABBBCCDE"), 2) == 10


def test_edges():
    s = Solution()
    assert s.leastInterval(["K"], 5) == 1
    assert s.leastInterval(["K", "K"], 0) == 2
    assert s.leastInterval(["K", "K"], 4) == 6
    assert s.leastInterval(list("ABCDEF"), 3) == 6


def brute_least_interval(tasks, n):
    letters = sorted(set(tasks))
    start = tuple((tasks.count(ch), 0) for ch in letters)

    @cache
    def best(state):
        if all(left == 0 for left, _ in state):
            return 0
        cooled = tuple((left, max(wait - 1, 0)) for left, wait in state)
        res = 1 + best(cooled) if cooled != state else float("inf")
        for i, (left, wait) in enumerate(state):
            if left and not wait:
                nxt = list(cooled)
                nxt[i] = (left - 1, n)
                res = min(res, 1 + best(tuple(nxt)))
        return res

    return best(start)


def test_random_against_brute():
    rng = random.Random(621)
    for _ in range(300):
        tasks = [rng.choice("ABC") for _ in range(rng.randint(1, 7))]
        n = rng.randint(0, 3)
        assert Solution().leastInterval(tasks, n) == brute_least_interval(tasks, n)
