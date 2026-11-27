# ---
# id: lc.hand-of-straights
# title: Hand of Straights
# kind: problem
# topics: [array, greedy, sorting, hashing]
# patterns: [greedy, counting]
# structures: [counter]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 846, slug: hand-of-straights}
# complexity: {time: "O(n log n)", space: "O(n)"}
# prompt: hand lists card values, possibly with repeats. Decide whether all the cards
#   can be dealt into groups of exactly groupSize cards where each group is a run of
#   groupSize consecutive values.
# notes: The smallest card left must start a run. Walk the distinct values in sorted
#   order and, from each value that still has copies, take that many runs at once;
#   any card of the run in short supply means false.
# ---
import random
from collections import Counter
from typing import List


# @prefill-start
class Solution:
    def isNStraightHand(self, hand: List[int], groupSize: int) -> bool:
        # @prefill-end
        # @type-start
        if len(hand) % groupSize:
            return False
        count = Counter(hand)
        for start in sorted(count):
            need = count[start]
            if need == 0:
                continue
            for card in range(start, start + groupSize):
                if count[card] < need:  # @blank
                    return False
                count[card] -= need  # @blank
        return True


# @type-end


# @tests
def brute_straights(hand, size):
    cards = sorted(hand)
    while cards:
        low = cards[0]
        for card in range(low, low + size):
            if card not in cards:
                return False
            cards.remove(card)
    return True


def test_straights():
    s = Solution()
    assert s.isNStraightHand([5, 3, 4, 6, 7, 8], 3)
    assert s.isNStraightHand([2, 1, 2, 3, 3, 4], 3)
    assert s.isNStraightHand([1, 2, 4, 5], 2)
    assert not s.isNStraightHand([1, 2, 3, 3, 4, 6], 3)


def test_edges():
    s = Solution()
    assert s.isNStraightHand([9], 1)
    assert not s.isNStraightHand([1, 2, 3], 2)
    assert s.isNStraightHand([4, 4, 5, 5], 2)
    assert not s.isNStraightHand([7, 7], 2)
    assert not s.isNStraightHand([0, 2], 2)
    assert s.isNStraightHand([1, 1, 2, 2, 3, 3], 3)


def test_random_against_brute():
    rng = random.Random(846)
    for _ in range(400):
        hand = [rng.randint(0, 5) for _ in range(rng.randint(1, 9))]
        size = rng.randint(1, 4)
        assert Solution().isNStraightHand(hand, size) == brute_straights(hand, size)
