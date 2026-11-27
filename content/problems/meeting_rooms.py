# ---
# id: lc.meeting-rooms
# title: Meeting Rooms
# kind: problem
# topics: [interval, sorting]
# patterns: [interval]
# structures: [list]
# difficulty: easy
# sources: [neetcode-150, blind-75]
# leetcode: {id: 252, slug: meeting-rooms}
# related: [lc.meeting-rooms-ii]
# complexity: {time: "O(n log n)", space: "O(1) besides sorting"}
# prompt: Meetings are given as [start, end] times. Can one person attend all of them?
#   A meeting may begin at the very moment another one ends.
# notes: After sorting by start, only neighbours can clash: fail as soon as a meeting
#   starts strictly before the previous one ends.
# ---
import random
from itertools import combinations
from typing import List


# @prefill-start
class Solution:
    def canAttendMeetings(self, intervals: List[List[int]]) -> bool:
        # @prefill-end
        # @type-start
        intervals.sort()
        for i in range(1, len(intervals)):
            if intervals[i][0] < intervals[i - 1][1]:  # @blank
                return False
        return True


# @type-end


# @tests
def brute_can_attend(intervals):
    for a, b in combinations(intervals, 2):
        if a[0] < b[1] and b[0] < a[1]:
            return False
    return True


def test_examples():
    s = Solution()
    assert s.canAttendMeetings([[9, 10], [1, 4], [5, 8]])
    assert not s.canAttendMeetings([[9, 12], [1, 4], [11, 13]])
    assert not s.canAttendMeetings([[1, 10], [3, 4]])


def test_edges():
    s = Solution()
    assert s.canAttendMeetings([])
    assert s.canAttendMeetings([[2, 6]])
    assert s.canAttendMeetings([[4, 6], [2, 4], [6, 7]])
    assert not s.canAttendMeetings([[3, 5], [3, 5]])


def test_random_against_brute():
    s = Solution()
    rng = random.Random(252)
    for _ in range(400):
        intervals = []
        for _ in range(rng.randint(0, 5)):
            a = rng.randint(0, 20)
            intervals.append([a, rng.randint(a + 1, 22)])
        expected = brute_can_attend(intervals)
        assert s.canAttendMeetings([iv[:] for iv in intervals]) == expected
