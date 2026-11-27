# ---
# id: lc.car-fleet
# title: Car Fleet
# kind: problem
# topics: [array, sorting, stack]
# patterns: [monotonic-stack]
# structures: [stack]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 853, slug: car-fleet}
# complexity: {time: "O(n log n)", space: "O(n)"}
# prompt: Cars on a one-lane road drive toward a target mile, each from its own
#   distinct starting mile at its own constant speed. No car may pass another: a
#   faster car that catches up slows down and they move on as one group. How many
#   groups reach the target? Catching up exactly at the target counts as joining.
# notes: Walk the cars from the one closest to the target backward and compute each
#   car's solo arrival time. A car only starts a new fleet if it would arrive strictly
#   later than the fleet in front; otherwise it is absorbed.
# ---
import random
from fractions import Fraction
from typing import List


# @prefill-start
class Solution:
    def carFleet(self, target: int, position: List[int], speed: List[int]) -> int:
        # @prefill-end
        # @type-start
        stack = []
        for p, s in sorted(zip(position, speed), reverse=True):
            t = (target - p) / s  # @blank
            if not stack or t > stack[-1]:  # @blank
                stack.append(t)
        return len(stack)


# @type-end


# @tests
def brute_car_fleet(target, position, speed):
    times = [Fraction(target - p, s) for p, s in zip(position, speed)]
    fleets = 0
    for i, p in enumerate(position):
        ahead = [times[j] for j, q in enumerate(position) if q > p]
        if all(times[i] > t for t in ahead):
            fleets += 1
    return fleets


def test_examples():
    s = Solution()
    assert s.carFleet(15, [1, 4, 9, 13, 6], [3, 2, 2, 1, 1]) == 3
    assert s.carFleet(10, [1, 3, 6], [5, 3, 1]) == 1
    assert s.carFleet(20, [0, 5, 10], [1, 1, 1]) == 3


def test_edges():
    s = Solution()
    assert s.carFleet(10, [3], [3]) == 1
    assert s.carFleet(10, [4, 8], [3, 1]) == 1
    assert s.carFleet(10, [4, 8], [2, 1]) == 2
    assert s.carFleet(10, [8, 4], [1, 5]) == 1


def test_random_against_brute():
    s = Solution()
    rng = random.Random(853)
    for _ in range(300):
        target = rng.randint(1, 15)
        n = rng.randint(1, min(7, target))
        position = rng.sample(range(target), n)
        speed = [rng.randint(1, 5) for _ in range(n)]
        expected = brute_car_fleet(target, position, speed)
        assert s.carFleet(target, position, speed) == expected
