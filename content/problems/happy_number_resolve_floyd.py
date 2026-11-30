# ---
# id: lc.happy-number.resolve-floyd
# title: "Happy Number (re-solve: Floyd's slow and fast pointers)"
# kind: problem
# topics: [math, cycle]
# patterns: [fast-slow-pointers]
# difficulty: easy
# sources: [neetcode-150]
# leetcode: {id: 202, slug: happy-number}
# complexity: {time: "O(log n)", space: "O(1)"}
# variant_of: lc.happy-number
# drill_type: resolve
# recall: true
# forbids: [set]
# prompt: Re-solve Happy Number from a blank editor, in this style - Floyd's cycle
#   check, a slow number taking one digit-square step and a fast one taking two.
# notes: If the sequence cycles, fast laps slow and they meet; if it reaches 1, fast
#   gets there first and stays. O(1) space instead of a seen set.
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
                x, digit = divmod(x, 10)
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
    while n not in seen:
        seen.add(n)
        n = sum(int(ch) ** 2 for ch in str(n))
    return 1 in seen


def test_happy():
    s = Solution()
    assert s.isHappy(1) is True
    assert s.isHappy(10) is True
    assert s.isHappy(68) is True


def test_unhappy_cycles():
    s = Solution()
    assert s.isHappy(3) is False
    assert s.isHappy(16) is False
    assert s.isHappy(145) is False
    assert s.isHappy(2**31 - 1) is False


def test_random_against_brute():
    rng = random.Random(2022)
    for _ in range(300):
        n = rng.randint(1, 10**6)
        assert Solution().isHappy(n) == brute_is_happy(n)
