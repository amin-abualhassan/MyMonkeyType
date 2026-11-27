# ---
# id: lc.happy-number
# title: Happy Number
# kind: problem
# topics: [math, cycle]
# patterns: [fast-slow-pointers]
# difficulty: easy
# sources: [neetcode-150]
# leetcode: {id: 202, slug: happy-number}
# complexity: {time: "O(log n)", space: "O(1)"}
# prompt: Keep replacing a positive integer with the sum of the squares of its
#   decimal digits. Report whether this process ever reaches 1 rather than circling
#   forever.
# notes: The sequence either reaches 1 or falls into a cycle, so run slow and fast
#   pointers over it (a seen set works too). Pull digits off with divmod(x, 10).
# ---
import random


# @prefill-start
class Solution:
    def isHappy(self, n: int) -> bool:
        # @prefill-end
        # @type-start
        def next_num(x: int) -> int:
            total = 0
            while x:
                x, digit = divmod(x, 10)  # @blank
                total += digit * digit
            return total

        slow, fast = n, next_num(n)
        while fast != 1 and slow != fast:
            slow = next_num(slow)
            fast = next_num(next_num(fast))  # @blank
        return fast == 1


# @type-end


# @tests
def brute_is_happy(n):
    seen = set()
    while n != 1 and n not in seen:
        seen.add(n)
        n = sum(int(ch) ** 2 for ch in str(n))
    return n == 1


def test_is_happy():
    s = Solution()
    assert s.isHappy(1) is True
    assert s.isHappy(7) is True
    assert s.isHappy(100) is True
    assert s.isHappy(2) is False
    assert s.isHappy(4) is False


def test_small_range_and_large():
    s = Solution()
    happy = [n for n in range(1, 50) if s.isHappy(n)]
    assert happy == [1, 7, 10, 13, 19, 23, 28, 31, 32, 44, 49]
    assert s.isHappy(2**31 - 1) == brute_is_happy(2**31 - 1)
    assert s.isHappy(1_000_000_000) is True


def test_random_against_brute():
    rng = random.Random(202)
    for _ in range(400):
        n = rng.randint(1, 10**9)
        assert Solution().isHappy(n) == brute_is_happy(n)
