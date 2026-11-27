# ---
# id: lc.gas-station
# title: Gas Station
# kind: problem
# topics: [array, greedy]
# patterns: [greedy]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 134, slug: gas-station}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: Stations stand around a circular road. At station i you can take gas[i]
#   units of fuel, and driving from station i to the next one burns cost[i]. You set
#   off with an empty tank. Return the station index from which a full lap is
#   possible, or -1 when there is none; if a lap is possible, the start is unique.
# notes: If the total gas is less than the total cost, no start works; otherwise one
#   does. Whenever the tank goes negative after station i, no station from the
#   current start up to i can be the start, so restart at i + 1 with an empty tank.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def canCompleteCircuit(self, gas: List[int], cost: List[int]) -> int:
        # @prefill-end
        # @type-start
        if sum(gas) < sum(cost):
            return -1
        res = 0
        tank = 0
        for i in range(len(gas)):
            tank += gas[i] - cost[i]
            if tank < 0:
                tank = 0
                res = i + 1  # @blank
        return res


# @type-end


# @tests
def brute_starts(gas, cost):
    n = len(gas)
    starts = []
    for start in range(n):
        tank = 0
        for k in range(n):
            i = (start + k) % n
            tank += gas[i] - cost[i]
            if tank < 0:
                break
        else:
            starts.append(start)
    return starts


def test_can_complete_circuit():
    s = Solution()
    assert s.canCompleteCircuit([1, 5, 2, 3], [3, 2, 4, 2]) == 1
    assert s.canCompleteCircuit([2, 2, 2], [3, 3, 1]) == -1
    assert s.canCompleteCircuit([0, 0, 9], [2, 3, 4]) == 2


def test_edges():
    s = Solution()
    assert s.canCompleteCircuit([4], [4]) == 0
    assert s.canCompleteCircuit([3], [5]) == -1
    assert s.canCompleteCircuit([1, 4], [3, 2]) == 1
    assert s.canCompleteCircuit([6, 0, 0], [1, 2, 3]) == 0


def test_random_against_brute():
    rng = random.Random(134)
    for _ in range(400):
        n = rng.randint(1, 7)
        gas = [rng.randint(0, 6) for _ in range(n)]
        cost = [rng.randint(0, 6) for _ in range(n)]
        starts = brute_starts(gas, cost)
        res = Solution().canCompleteCircuit(gas, cost)
        if starts:
            assert res in starts
        else:
            assert res == -1
