# ---
# id: lc.maximum-profit-in-job-scheduling
# title: Maximum Profit in Job Scheduling
# kind: problem
# topics: [dp, sorting, searching, interval]
# patterns: [dp-1d, binary-search]
# structures: [array]
# difficulty: hard
# sources: [grind-75]
# leetcode: {id: 1235, slug: maximum-profit-in-job-scheduling}
# related: [lc.non-overlapping-intervals]
# complexity: {time: "O(n log n)", space: "O(n)"}
# prompt: Each job has a start time, an end time (later than its start) and a profit.
#   Choose jobs that never run at the same moment to maximise the total profit; a job
#   may start exactly when the previous chosen one ends.
# notes: Sort jobs by start and fill dp from the back: dp[i] is the best profit using
#   jobs i.. only, either skipping job i (dp[i + 1]) or taking it and jumping to the
#   first job that starts at or after its end, found with bisect_left on the starts.
# ---
import bisect
import random
from itertools import combinations
from typing import List


# @prefill-start
class Solution:
    def jobScheduling(
        self, startTime: List[int], endTime: List[int], profit: List[int]
    ) -> int:
        # @prefill-end
        # @type-start
        jobs = sorted(zip(startTime, endTime, profit))
        starts = [s for s, _, _ in jobs]
        n = len(jobs)
        dp = [0] * (n + 1)
        for i in range(n - 1, -1, -1):
            j = bisect.bisect_left(starts, jobs[i][1])  # @blank
            dp[i] = max(dp[i + 1], jobs[i][2] + dp[j])  # @blank
        return dp[0]


# @type-end


# @tests
def brute_job_scheduling(start, end, profit):
    jobs = list(zip(start, end, profit))
    best = 0
    for k in range(1, len(jobs) + 1):
        for chosen in combinations(jobs, k):
            pairs = combinations(chosen, 2)
            if all(a[1] <= b[0] or b[1] <= a[0] for a, b in pairs):
                best = max(best, sum(p for _, _, p in chosen))
    return best


def test_examples():
    s = Solution()
    assert s.jobScheduling([1, 2, 4], [3, 5, 6], [20, 30, 15]) == 35
    assert s.jobScheduling([1, 3, 5], [3, 5, 7], [4, 4, 4]) == 12
    assert s.jobScheduling([1, 2, 3, 6], [10, 4, 6, 9], [50, 15, 20, 18]) == 50
    assert s.jobScheduling([1, 2, 3, 6], [10, 4, 6, 9], [30, 15, 20, 18]) == 38


def test_edges():
    s = Solution()
    assert s.jobScheduling([4], [9], [7]) == 7
    assert s.jobScheduling([1, 1, 1], [5, 5, 5], [3, 9, 4]) == 9
    assert s.jobScheduling([5, 1], [8, 5], [2, 3]) == 5
    assert s.jobScheduling([], [], []) == 0


def test_random_against_brute():
    s = Solution()
    rng = random.Random(1235)
    for _ in range(300):
        n = rng.randint(1, 7)
        start = [rng.randint(1, 10) for _ in range(n)]
        end = [a + rng.randint(1, 5) for a in start]
        profit = [rng.randint(1, 20) for _ in range(n)]
        expected = brute_job_scheduling(start, end, profit)
        assert s.jobScheduling(start, end, profit) == expected
