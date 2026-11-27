# ---
# id: lc.detect-squares
# title: Detect Squares
# kind: problem
# topics: [design, hashing, geometry]
# patterns: [counting, design]
# structures: [counter]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 2013, slug: detect-squares}
# complexity: {time: "O(1) add, O(p) count for p distinct points", space: "O(p)"}
# prompt: Build a structure that collects points on a plane, repeats allowed.
#   add(point) stores one more copy of [x, y]. count(point) reports in how many ways
#   three stored points (each copy counted separately) complete an axis-aligned
#   square of positive area with the query point as the fourth corner.
# notes: Treat each stored point as the corner diagonal to the query (|dx| == |dy|
#   and both non-zero) and multiply the counts of the two remaining corners. Counter
#   returns 0 for a missing key without inserting it, so the loop stays safe.
# ---
import random
from collections import Counter
from typing import List


# @prefill-start
class DetectSquares:
    # @prefill-end
    # @type-start
    def __init__(self):
        self.points = Counter()

    def add(self, point: List[int]) -> None:
        self.points[tuple(point)] += 1

    def count(self, point: List[int]) -> int:
        px, py = point
        res = 0
        for (x, y), cnt in self.points.items():
            if abs(px - x) != abs(py - y) or x == px:  # @blank
                continue
            res += cnt * self.points[(x, py)] * self.points[(px, y)]  # @blank
        return res


# @type-end


# @tests
def brute_count(added, point):
    px, py = point
    res = 0
    for side in range(1, 12):
        for sx in (1, -1):
            for sy in (1, -1):
                qx, qy = px + sx * side, py + sy * side
                res += (
                    added.count([qx, py])
                    * added.count([px, qy])
                    * added.count([qx, qy])
                )
    return res


def test_single_square_and_duplicates():
    ds = DetectSquares()
    ds.add([1, 1])
    ds.add([1, 4])
    ds.add([4, 1])
    assert ds.count([4, 4]) == 1
    assert ds.count([4, 5]) == 0
    ds.add([1, 4])
    assert ds.count([4, 4]) == 2
    ds.add([4, 1])
    assert ds.count([4, 4]) == 4


def test_no_area_and_rectangles():
    ds = DetectSquares()
    assert ds.count([0, 0]) == 0
    ds.add([2, 2])
    ds.add([2, 2])
    ds.add([2, 2])
    assert ds.count([2, 2]) == 0
    ds.add([0, 0])
    ds.add([0, 3])
    ds.add([5, 0])
    assert ds.count([5, 3]) == 0
    assert len(ds.points) == 4


def test_query_point_need_not_be_stored():
    ds = DetectSquares()
    for p in ([0, 0], [0, 2], [2, 0], [4, 0], [4, 2], [2, 4], [4, 4], [0, 4]):
        ds.add(p)
    assert ds.count([2, 2]) == 4
    ds.add([2, 2])
    assert ds.count([0, 0]) == 2


def test_random_against_brute():
    rng = random.Random(2013)
    for _ in range(300):
        ds = DetectSquares()
        added = []
        for _ in range(rng.randint(0, 25)):
            p = [rng.randint(0, 4), rng.randint(0, 4)]
            ds.add(p)
            added.append(p)
            if rng.random() < 0.3:
                q = [rng.randint(0, 4), rng.randint(0, 4)]
                assert ds.count(q) == brute_count(added, q)
