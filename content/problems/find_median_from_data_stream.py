# ---
# id: lc.find-median-from-data-stream
# title: Find Median from Data Stream
# kind: problem
# topics: [heap, design, streaming, median]
# patterns: [two-heaps]
# structures: [heap]
# difficulty: hard
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 295, slug: find-median-from-data-stream}
# complexity: {time: "O(log n) add, O(1) median", space: "O(n)"}
# prompt: Design a class that receives integers one by one through addNum and can,
#   at any moment, report the median of everything received so far through
#   findMedian (the mean of the two middle values when the count is even).
# notes: small is a max-heap (negated) of the lower half, large a min-heap of the
#   upper half. Every number goes through small into large, then large hands one
#   back if it got bigger, so small has the extra element and its top is the median.
# ---
import heapq


# @prefill-start
class MedianFinder:
    # @prefill-end
    # @type-start
    def __init__(self):
        self.small = []
        self.large = []

    def addNum(self, num: int) -> None:
        heapq.heappush(self.small, -num)
        heapq.heappush(self.large, -heapq.heappop(self.small))
        if len(self.large) > len(self.small):
            heapq.heappush(self.small, -heapq.heappop(self.large))

    def findMedian(self) -> float:
        if len(self.small) > len(self.large):
            return -self.small[0]
        return (-self.small[0] + self.large[0]) / 2


# @type-end


# @tests
import random
import statistics


def test_running_median():
    m = MedianFinder()
    m.addNum(6)
    assert m.findMedian() == 6
    m.addNum(2)
    assert m.findMedian() == 4
    m.addNum(9)
    assert m.findMedian() == 6
    m.addNum(3)
    assert m.findMedian() == 4.5


def test_duplicates_and_negatives():
    m = MedianFinder()
    for x in [-5, -5, -5]:
        m.addNum(x)
    assert m.findMedian() == -5
    m.addNum(-8)
    assert m.findMedian() == -5
    for x in [0, 1, 2]:
        m.addNum(x)
    assert m.findMedian() == -5
    m.addNum(3)
    assert m.findMedian() == -2.5


def test_against_statistics():
    rng = random.Random(295)
    m = MedianFinder()
    seen = []
    for _ in range(300):
        x = rng.randint(-50, 50)
        m.addNum(x)
        seen.append(x)
        assert m.findMedian() == statistics.median(seen)
        assert 0 <= len(m.small) - len(m.large) <= 1
