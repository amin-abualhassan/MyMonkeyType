# ---
# id: lc.reverse-integer
# title: Reverse Integer
# kind: problem
# topics: [math]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 7, slug: reverse-integer}
# complexity: {time: "O(log |x|)", space: "O(1)"}
# prompt: Reverse the decimal digits of a signed 32-bit integer and keep its sign.
#   If the reversed value falls outside the signed 32-bit range, return 0 instead.
#   Act as if nothing wider than 32 bits can be stored.
# notes: Work on abs(x) and restore the sign at the end. Check
#   res > (int_max - digit) // 10 before computing res * 10 + digit, so the reversed
#   value never goes past the range. (abs(-2**31) is itself one past it; Python
#   doesn't mind, a fixed-width language would treat that input on its own.)
# ---
import random


# @prefill-start
class Solution:
    def reverse(self, x: int) -> int:
        # @prefill-end
        # @type-start
        int_max = 2**31 - 1
        sign = -1 if x < 0 else 1
        x = abs(x)
        res = 0
        while x:
            x, digit = divmod(x, 10)
            if res > (int_max - digit) // 10:  # @blank
                return 0
            res = res * 10 + digit
        return sign * res


# @type-end


# @tests
def brute_reverse(x):
    sign = -1 if x < 0 else 1
    res = sign * int(str(abs(x))[::-1])
    return res if -(2**31) <= res <= 2**31 - 1 else 0


def test_reverse():
    s = Solution()
    assert s.reverse(0) == 0
    assert s.reverse(456) == 654
    assert s.reverse(-907) == -709
    assert s.reverse(5300) == 35
    assert s.reverse(-8) == -8


def test_32_bit_bounds():
    s = Solution()
    assert s.reverse(2**31 - 1) == 0
    assert s.reverse(-(2**31)) == 0
    assert s.reverse(1463847412) == 2147483641
    assert s.reverse(-1463847412) == -2147483641
    assert s.reverse(1563847412) == 0
    assert s.reverse(-1563847412) == 0
    assert s.reverse(1999999999) == 0


def test_random_against_brute():
    rng = random.Random(7)
    for _ in range(500):
        if rng.random() < 0.5:
            x = rng.randint(-(2**31), 2**31 - 1)
        else:
            x = rng.randint(-99999, 99999)
        assert Solution().reverse(x) == brute_reverse(x)
