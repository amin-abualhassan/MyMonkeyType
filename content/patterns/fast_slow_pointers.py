# ---
# id: pattern.fast-slow-pointers
# title: Fast and slow pointers (Floyd's cycle start)
# kind: pattern
# topics: [cycle]
# patterns: [fast-slow-pointers]
# difficulty: medium
# sources: [core]
# tags: [floyd, find-duplicate, happy-number, linked-list-cycle]
# complexity: {time: "O(mu + lambda)", space: "O(1)"}
# prompt: Starting from x0 and applying f over and over must eventually loop. Return
#   the first value of the sequence x0, f(x0), f(f(x0)), ... that lies on the loop.
# notes: Phase 1, slow takes one step and fast two until they meet inside the loop.
#   Phase 2, restart slow at x0 and move both one step at a time; they meet at the
#   loop's entry. Works for any x -> f(x): node.next, i -> nums[i], digit squares.
# ---
import random
from collections.abc import Callable


# @type-start
def cycle_start(f: Callable[[int], int], x0: int) -> int:
    slow = fast = x0
    while True:
        slow = f(slow)
        fast = f(f(fast))
        if slow == fast:
            break
    slow = x0
    while slow != fast:
        slow = f(slow)
        fast = f(fast)
    return slow


# @type-end


# @tests
def first_repeat(f, x0):
    seen = set()
    x = x0
    while x not in seen:
        seen.add(x)
        x = f(x)
    return x


def test_find_duplicate():
    nums = [2, 4, 1, 3, 4]
    assert cycle_start(lambda i: nums[i], 0) == 4
    nums = [2, 5, 1, 1, 4, 3]
    assert cycle_start(lambda i: nums[i], 0) == 1
    nums = [1, 1]
    assert cycle_start(lambda i: nums[i], 0) == 1


def test_happy_numbers():
    def digit_squares(n):
        return sum(int(d) ** 2 for d in str(n))

    assert cycle_start(digit_squares, 1) == 1
    assert cycle_start(digit_squares, 7) == 1
    assert cycle_start(digit_squares, 3) == 37
    assert cycle_start(digit_squares, 4) == 4


def test_whole_sequence_is_a_loop():
    nxt = [1, 2, 0]
    assert cycle_start(lambda i: nxt[i], 0) == 0
    assert cycle_start(lambda i: i, 5) == 5


def test_matches_brute_force():
    rng = random.Random(13)
    for _ in range(300):
        n = rng.randint(1, 15)
        nxt = [rng.randrange(n) for _ in range(n)]
        x0 = rng.randrange(n)
        f = nxt.__getitem__
        assert cycle_start(f, x0) == first_repeat(f, x0)
