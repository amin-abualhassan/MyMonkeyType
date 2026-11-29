# ---
# id: drill.numbers
# title: Numbers and maths
# kind: drill
# topics: [math, number-theory]
# difficulty: medium
# drill_type: write
# notes: Integer maths that interview code leans on, and where Python differs from
#   C and Java (floor division, modulo sign, no overflow, banker's rounding).
# items:
#   - id: floor-vs-trunc
#     title: Floor vs truncate a negative quotient
#     difficulty: easy
#     tags: [seed]
#     prompt: Divide `a` by `b` two ways, floored (Python's way) and truncated toward
#       zero (the C and Java way), as a tuple.
#     expect: "(-4, -3)"
#     notes: "`//` floors toward negative infinity, so -7 // 2 is -4; `int(a / b)` drops
#       the fraction and gives -3."
#   - id: last-digit
#     title: Last digit and the rest
#     difficulty: easy
#     tags: [seed]
#     prompt: The last digit of `n` and `n` without its last digit, as a tuple, with
#       integer arithmetic.
#     expect: "(4, 123)"
#     notes: "`n % 10` is the last digit and `n // 10` drops it, the two halves of every
#       digit loop."
#   - id: ceil-div
#     title: Ceiling division with integers
#     difficulty: easy
#     tags: [seed]
#     prompt: |-
#       Write `ceil_div(a, b)`, the ceiling of `a / b` for positive ints, using integer
#       math only (no floats, no `math.ceil`); `ceil_div(7, 2)` is 4.
#     check: "ceil_div(7, 2) == 4 and ceil_div(8, 2) == 4 and ceil_div(1, 5) == 1
#       and type(ceil_div(9, 4)) is int"
#     notes: "Adding `b - 1` before flooring rounds any remainder up; `-(-a // b)` does
#       the same by flooring a negative."
#   - id: bin-and-back
#     title: To binary and back
#     difficulty: easy
#     tags: [seed]
#     prompt: Turn `n` into a binary string `s` with `bin`, then turn `s` back into an
#       int `back`.
#     check: "s == '0b101' and back == 5"
#     notes: "`bin` adds a `0b` prefix, which `int(s, 2)` accepts; `int('101', 2)` parses
#       bare digits too."
#   - id: mod-negative
#     title: Modulo with negative numbers
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       (-7 % 3, 7 % -3, (0 - 1) % 5)
#       ```
#     expect: "(2, -2, 4)"
#     notes: "`a % b` takes the sign of `b`, so `a == a // b * b + a % b` holds and
#       `(i - 1) % n` wraps an index backwards; C and Java give -1 for -7 % 3."
#   - id: divmod
#     title: Quotient and remainder in one call
#     drill_type: translate
#     difficulty: easy
#     prompt: |-
#       Rewrite with one built-in call that returns both values.
#       ```python
#       mins = total // 60
#       secs = total % 60
#       ```
#     check: "mins == 2 and secs == 15"
#     notes: "`divmod(a, b)` returns `(a // b, a % b)` in one step, with the same floor
#       rules for negatives."
#   - id: pow-mod
#     title: Fast modular power
#     difficulty: easy
#     prompt: 3 to the power 200, modulo `MOD`, with fast modular exponentiation in one
#       call.
#     expect: "136318165"
#     notes: Three-argument `pow` reduces as it squares, O(log e) with small numbers;
#       `3**200 % MOD` is exact too (ints never overflow) but builds a 317-bit number.
#   - id: mod-every-step
#     title: Product modulo 10**9 + 7
#     drill_type: fix
#     prompt: |-
#       This should keep the product of `nums` modulo one billion and seven as an
#       exact int, but `res` comes out a float (and wrong). Fix it.
#       ```python
#       MOD = 1e9 + 7
#       res = 1
#       for x in nums:
#           res = res * x % MOD
#       ```
#     check: "type(MOD) is int and type(res) is int
#       and res == math.prod(nums) % 1_000_000_007"
#     notes: "`1e9` is a float, so everything mixed with it turns float and loses digits
#       past 2**53. Python ints never overflow; reduce at each step when the task asks
#       for the answer modulo 10**9 + 7, which also keeps the numbers small."
#   - id: inf-distances
#     title: A distance table of infinities
#     difficulty: easy
#     prompt: Make `dist`, a list of `n` infinite distances, then set the distance of
#       `src` to 0.
#     check: "dist == [float('inf'), float('inf'), 0, float('inf')]"
#     notes: Infinity is bigger than every int, so `min` and `<` work against it;
#       `[x] * n` is safe here because floats are immutable.
#   - id: gcd-lcm
#     title: gcd and lcm
#     difficulty: easy
#     prompt: The greatest common divisor and least common multiple of `a` and `b`, as
#       a tuple, with `math`.
#     expect: "(6, 36)"
#     notes: "`math.lcm` needs Python 3.9+; by hand it is `a * b // gcd(a, b)`. Euclid's
#       gcd is O(log min(a, b))."
#   - id: perfect-squares
#     title: Perfect squares with isqrt
#     prompt: Keep the perfect squares in `nums`, testing each with `math.isqrt`.
#     expect: "[16, 0, 1, 25]"
#     notes: "`math.isqrt` is the exact integer square root; `int(x ** 0.5)` goes
#       through a float and can be off by one for big x."
#   - id: comb-factorial
#     title: Combinations and factorial
#     difficulty: easy
#     prompt: The number of ways to choose `k` of `n` items and the number of ways to
#       order all `n`, as a tuple, with `math`.
#     expect: "(10, 120)"
#     notes: "`math.comb(n, k)` is n! / (k! (n - k)!) computed exactly; `math.perm(n, k)`
#       counts ordered picks."
#   - id: round-half-even
#     title: Banker's rounding
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       [round(0.5), round(1.5), round(2.5), round(3.5)]
#       ```
#     expect: "[0, 2, 2, 4]"
#     notes: "`round` sends an exact half to the even neighbour (banker's rounding). For
#       half-up on positive numbers use `int(x + 0.5)`."
#   - id: digit-sum
#     title: Digit sum loop
#     prompt: Add up the digits of `n` into `total` with a loop that peels off the last
#       digit (no `str`).
#     check: "total == 18"
#     notes: O(number of digits). `n % 10` is the last digit and `n //= 10` drops it;
#       take `abs(n)` first for negatives.
#   - id: reverse-int
#     title: Reverse an integer
#     difficulty: hard
#     prompt: |-
#       Write `reverse_int(x)` that reverses the digits of `x` with integer math,
#       keeping the sign: `reverse_int(-123)` is -321 and `reverse_int(1200)` is 21.
#     check: "reverse_int(-123) == -321 and reverse_int(1200) == 21
#       and reverse_int(7) == 7 and reverse_int(0) == 0 and reverse_int(-50) == -5"
#     notes: "Work on `abs(x)`, since in Python -123 % 10 is 7, not -3. Each step does
#       `res * 10 + last digit`; O(digits)."
#   - id: base-format
#     title: Binary and hex strings
#     drill_type: predict
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       (format(10, "b"), format(10, "08b"), hex(255), int("ff", 16))
#       ```
#     expect: "('1010', '00001010', '0xff', 255)"
#     notes: The format spec `b` gives binary without the `0b` prefix and `08b` pads
#       it to 8 digits; `hex` keeps its `0x`, and `int(s, 16)` parses hex.
# ---
import math

# @item floor-vs-trunc
# @setup
a, b = -7, 2
# @answer
(a // b, int(a / b))
# @alt
(a // b, math.trunc(a / b))

# @item last-digit
# @setup
n = 1234
# @answer
(n % 10, n // 10)


# @item ceil-div
def ceil_div(a, b):
    return (a + b - 1) // b


# @alt
def ceil_div(a, b):
    return -(-a // b)


# @item bin-and-back
# @setup
n = 5
# @answer
s = bin(n)
back = int(s, 2)
# @alt
s = bin(n)
back = int(s[2:], 2)

# @item mod-negative
(2, -2, 4)

# @item divmod
# @setup
total = 135
# @answer
mins, secs = divmod(total, 60)

# @item pow-mod
# @setup
MOD = 10**9 + 7
# @answer
pow(3, 200, MOD)

# @item mod-every-step
# @setup
nums = [123456789, 987654321, 555555555]
# @answer
MOD = 10**9 + 7
res = 1
for x in nums:
    res = res * x % MOD
# @alt
MOD = 1_000_000_007
res = 1
for x in nums:
    res = res * x % MOD

# @item inf-distances
# @setup
n, src = 4, 2
# @answer
dist = [float("inf")] * n
dist[src] = 0
# @alt
dist = [float("inf") for _ in range(n)]
dist[src] = 0

# @item gcd-lcm
# @setup
a, b = 12, 18
# @answer
(math.gcd(a, b), math.lcm(a, b))
# @alt
(math.gcd(a, b), a * b // math.gcd(a, b))

# @item perfect-squares
# @setup
nums = [16, 17, 0, 1, 26, 25]
# @answer
[x for x in nums if math.isqrt(x) ** 2 == x]

# @item comb-factorial
# @setup
n, k = 5, 2
# @answer
(math.comb(n, k), math.factorial(n))

# @item round-half-even
[0, 2, 2, 4]

# @item digit-sum
# @setup
n = 9045
# @answer
total = 0
while n:
    total += n % 10
    n //= 10
# @alt
total = 0
while n:
    n, d = divmod(n, 10)
    total += d


# @item reverse-int
def reverse_int(x):
    res, rest = 0, abs(x)
    while rest:
        res = res * 10 + rest % 10
        rest //= 10
    return -res if x < 0 else res


# @item base-format
("1010", "00001010", "0xff", 255)

# @tests
