# ---
# id: lc.meeting-rooms-ii
# title: Meeting Rooms II
# kind: problem
# topics: [interval, heap, sorting]
# patterns: [interval, sweep-line, greedy]
# structures: [heap]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 253, slug: meeting-rooms-ii}
# related: [lc.meeting-rooms]
# complexity: {time: "O(n log n)", space: "O(n)"}
# prompt: Meetings are given as [start, end] times. What is the smallest number of
#   rooms that lets every meeting happen? A room freed at time t can host a meeting
#   that starts at t.
# notes: Visit meetings by start time and keep a min-heap of end times, one per busy
#   room. If the earliest end is <= the new start, that room is reused (pop); push the
#   new end either way. The heap size at the end is the answer.
# ---
import heapq
import random
from typing import List


# @prefill-start
class Solution:
    def minMeetingRooms(self, intervals: List[List[int]]) -> int:
        # @prefill-end
        # @type-start
        intervals.sort()
        heap = []
        for start, end in intervals:
            if heap and heap[0] <= start:  # @blank
                heapq.heappop(heap)
            heapq.heappush(heap, end)  # @blank
        return len(heap)


# @type-end


# @tests
def brute_rooms(intervals):
    best = 0
    for t, _ in intervals:
        best = max(best, sum(1 for a, b in intervals if a <= t < b))
    return best


def test_examples():
    s = Solution()
    assert s.minMeetingRooms([[1, 5], [2, 6], [8, 9]]) == 2
    assert s.minMeetingRooms([[3, 7], [1, 2], [4, 9], [5, 6]]) == 3
    assert s.minMeetingRooms([[1, 10], [2, 3], [4, 5], [6, 7]]) == 2


def test_edges():
    s = Solution()
    assert s.minMeetingRooms([]) == 0
    assert s.minMeetingRooms([[4, 8]]) == 1
    assert s.minMeetingRooms([[1, 3], [3, 5], [5, 7]]) == 1
    assert s.minMeetingRooms([[2, 4], [2, 4], [2, 4]]) == 3


def test_random_against_brute():
    s = Solution()
    rng = random.Random(253)
    for _ in range(400):
        intervals = []
        for _ in range(rng.randint(0, 7)):
            a = rng.randint(0, 15)
            intervals.append([a, rng.randint(a + 1, 17)])
        expected = brute_rooms(intervals)
        assert s.minMeetingRooms([iv[:] for iv in intervals]) == expected
