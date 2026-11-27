# ---
# id: lc.multiply-strings
# title: Multiply Strings
# kind: problem
# topics: [string, math]
# patterns: [simulation]
# structures: [array, string]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 43, slug: multiply-strings}
# complexity: {time: "O(m * n)", space: "O(m + n)"}
# prompt: Two non-negative integers arrive as decimal strings. Return their product
#   as a decimal string without turning either whole string into an int: work digit
#   by digit, as in long multiplication on paper.
# notes: Digits i and j land in res[i + j + 1], with the carry going to res[i + j];
#   m + n slots always suffice. Return "0" early for a zero factor so stripping
#   leading zeros never leaves an empty string.
# ---
import random


# @prefill-start
class Solution:
    def multiply(self, num1: str, num2: str) -> str:
        # @prefill-end
        # @type-start
        if num1 == "0" or num2 == "0":
            return "0"
        res = [0] * (len(num1) + len(num2))
        for i in range(len(num1) - 1, -1, -1):
            for j in range(len(num2) - 1, -1, -1):
                total = res[i + j + 1] + int(num1[i]) * int(num2[j])  # @blank
                res[i + j + 1] = total % 10
                res[i + j] += total // 10  # @blank
        return "".join(map(str, res)).lstrip("0")


# @type-end


# @tests
def brute_multiply(num1, num2):
    return str(int(num1) * int(num2))


def random_number(rng):
    if rng.random() < 0.1:
        return "0"
    first = str(rng.randint(1, 9))
    rest = "".join(rng.choice("0123456789999") for _ in range(rng.randint(0, 11)))
    return first + rest


def test_multiply():
    s = Solution()
    assert s.multiply("12", "34") == "408"
    assert s.multiply("999", "999") == "998001"
    assert s.multiply("1", "1") == "1"
    assert s.multiply("50", "20") == "1000"


def test_zero_and_long():
    s = Solution()
    assert s.multiply("0", "0") == "0"
    assert s.multiply("0", "987") == "0"
    assert s.multiply("987", "0") == "0"
    assert s.multiply("9", "9") == "81"
    a, b = "98765432109876543210", "12345678901234567890"
    assert s.multiply(a, b) == str(int(a) * int(b))


def test_random_against_brute():
    rng = random.Random(43)
    for _ in range(400):
        num1, num2 = random_number(rng), random_number(rng)
        assert Solution().multiply(num1, num2) == brute_multiply(num1, num2)
