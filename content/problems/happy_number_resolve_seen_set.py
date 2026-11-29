# ---
# id: lc.happy-number.resolve-seen-set
# title: "Happy Number (re-solve: a set of seen numbers)"
# kind: problem
# topics: [math, cycle, hashing]
# patterns: [hashing]
# structures: [set]
# difficulty: easy
# sources: [neetcode-150]
# leetcode: {id: 202, slug: happy-number}
# complexity: {time: "O(log n)", space: "O(log n)"}
# variant_of: lc.happy-number
# drill_type: resolve
# recall: true
# requires: [set]
# prompt: Re-solve Happy Number from a blank editor, in this style - keep a set of the
#   numbers already visited and stop at 1 or at the first number that comes back.
# notes: A repeat means a cycle that will never reach 1. Simpler to recall than slow and
#   fast pointers, at the cost of storing every number visited.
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

        seen = set()
        while n != 1 and n not in seen:  # @blank
            seen.add(n)
            n = next_num(n)
        return n == 1


# @type-end


# @tests
def brute_is_happy(n):
    for _ in range(1000):
        if n == 1:
            return True
        n = sum(int(ch) ** 2 for ch in str(n))
    return n == 1


def test_happy():
    s = Solution()
    assert s.isHappy(1) is True
    assert s.isHappy(19) is True
    assert s.isHappy(97) is True


def test_unhappy_cycles():
    s = Solution()
    assert s.isHappy(4) is False
    assert s.isHappy(20) is False
    assert s.isHappy(89) is False
    assert s.isHappy(999_999_999) is False


def test_random_against_brute():
    rng = random.Random(2021)
    for _ in range(300):
        n = rng.randint(1, 10**6)
        assert Solution().isHappy(n) == brute_is_happy(n)
