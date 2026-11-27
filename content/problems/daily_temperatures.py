# ---
# id: lc.daily-temperatures
# title: Daily Temperatures
# kind: problem
# topics: [array, stack]
# patterns: [monotonic-stack]
# structures: [monotonic-stack]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 739, slug: daily-temperatures}
# related: [ds.monotonic-stack]
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: You have one temperature reading per day. For every day, report how many
#   days pass until a strictly warmer reading shows up, or 0 if none ever does.
# notes: Keep indices of days still waiting for a warmer one; their temperatures
#   never increase from bottom to top. A warmer day pops every colder index and
#   fills in i - j.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def dailyTemperatures(self, temperatures: List[int]) -> List[int]:
        # @prefill-end
        # @type-start
        res = [0] * len(temperatures)
        stack = []
        for i, t in enumerate(temperatures):
            while stack and temperatures[stack[-1]] < t:  # @blank
                j = stack.pop()
                res[j] = i - j  # @blank
            stack.append(i)
        return res


# @type-end


# @tests
def brute_daily(temps):
    res = []
    for i, t in enumerate(temps):
        wait = 0
        for j in range(i + 1, len(temps)):
            if temps[j] > t:
                wait = j - i
                break
        res.append(wait)
    return res


def test_examples():
    s = Solution()
    assert s.dailyTemperatures([50, 52, 49, 48, 55]) == [1, 3, 2, 1, 0]
    assert s.dailyTemperatures([60, 61, 62]) == [1, 1, 0]
    assert s.dailyTemperatures([70, 65, 60]) == [0, 0, 0]


def test_ties_and_edges():
    s = Solution()
    assert s.dailyTemperatures([40, 40, 40, 41]) == [3, 2, 1, 0]
    assert s.dailyTemperatures([33]) == [0]
    assert s.dailyTemperatures([]) == []
    assert s.dailyTemperatures([45, 30, 45, 30]) == [0, 1, 0, 0]


def test_random_against_brute():
    s = Solution()
    rng = random.Random(739)
    for _ in range(300):
        temps = [rng.randint(30, 36) for _ in range(rng.randint(0, 10))]
        assert s.dailyTemperatures(temps) == brute_daily(temps)
