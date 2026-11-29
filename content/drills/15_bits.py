# ---
# id: drill.bits
# title: Bit manipulation
# kind: drill
# topics: [bit, bitmask]
# patterns: [bit-manip]
# difficulty: medium
# drill_type: write
# notes: The bit operators, the single-bit masks and the classic tricks (lowest set
#   bit, XOR pairs, subsets as masks, popcount DP).
# items:
#   - id: operators
#     title: The six bit operators
#     drill_type: predict
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       (6 & 3, 6 | 3, 6 ^ 3, ~6, 6 << 2, 6 >> 1)
#       ```
#     expect: "(2, 7, 5, -7, 24, 3)"
#     notes: "`~x` is `-x - 1` (two's complement); `<< k` multiplies by 2**k and `>> k`
#       floor-divides by it."
#   - id: test-bits
#     title: Test bit i with a mask
#     difficulty: easy
#     prompt: List the positions below `n` whose bit is set in `x`, testing each with
#       the mask `1 << i`.
#     expect: "[1, 2, 4]"
#     notes: "`x & (1 << i)` is nonzero exactly when bit i is set; `(x >> i) & 1` gives
#       that bit as 0 or 1."
#   - id: set-clear-toggle
#     title: Set, clear and toggle bit i
#     prompt: Set bit `i`, clear bit `j`, then toggle bit `k` of `x`, with one augmented
#       assignment each.
#     check: "x == 0b100"
#     notes: "Set with `|`, clear with `& ~mask`, toggle with `^`; the mask is always
#       `1 << i`."
#   - id: drop-lowest-bit
#     title: Turn off the lowest set bit
#     prompt: Turn off the lowest set bit of every number in `nums`, with a
#       comprehension.
#     expect: "[8, 6, 0]"
#     notes: "`x - 1` flips the lowest set bit and the zeros below it, so `x & (x - 1)`
#       clears just that bit; looping it until 0 counts the set bits (Kernighan)."
#   - id: lowest-bit
#     title: Isolate the lowest set bit
#     prompt: The lowest set bit of `x` on its own, as a number, in one expression.
#     expect: "4"
#     notes: "`-x` is `~x + 1`, which shares only the lowest set bit with `x`; Fenwick
#       trees step with `i & -i`."
#   - id: bit-count
#     title: Count set bits with bit_count
#     drill_type: translate
#     difficulty: easy
#     prompt: |-
#       Rewrite with the `int` method that counts set bits directly (Python 3.10+).
#       ```python
#       counts = [bin(x).count("1") for x in nums]
#       ```
#     check: "counts == [0, 2, 3, 1]"
#     notes: "`int.bit_count()` is the popcount without building a string; for a
#       negative number it counts the bits of `abs(x)`."
#   - id: power-of-two
#     title: Power-of-two check
#     difficulty: hard
#     prompt: Keep the powers of two in `nums`, testing each with the `n & (n - 1)`
#       trick.
#     expect: "[1, 16, 64]"
#     notes: A power of two has exactly one set bit, so dropping it leaves 0; but 0
#       passes that test too, hence the `n > 0` guard. In Python `&` binds tighter
#       than `==`, unlike C.
#   - id: xor-single
#     title: The single number with XOR
#     prompt: Every number in `nums` appears twice except one; find it as `res` with
#       XOR, in O(1) extra space.
#     check: "res == 4"
#     notes: "`a ^ a == 0`, `a ^ 0 == a` and XOR is order-free, so the pairs cancel and
#       the single one is left; O(n) time."
#   - id: xor-swap
#     title: Swap with XOR
#     prompt: Swap `a` and `b` with three XOR assignments (no temp variable, no tuple).
#     check: "a == 9 and b == 6"
#     notes: "A classic trick; real code writes `a, b = b, a`. On a list it zeroes
#       `arr[i]` when `i == j`."
#   - id: subsets-by-mask
#     title: All subsets by counting masks
#     difficulty: hard
#     prompt: List every subset of `nums` as `res`, counting `mask` from 0 up to
#       `2**n - 1` and taking the items whose bit is set (bit 0 is the first item).
#     check: "res == [[], ['a'], ['b'], ['a', 'b'], ['c'], ['a', 'c'], ['b', 'c'],
#       ['a', 'b', 'c']]"
#     notes: 2**n masks, each read in O(n), so O(n * 2**n); mask k picks the items at
#       its set bits.
#   - id: submasks
#     title: Walk the submasks of a mask
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What does `res` hold after this loop?
#       ```python
#       mask, res = 0b1010, []
#       sub = mask
#       while sub:
#           res.append(sub)
#           sub = (sub - 1) & mask
#       res
#       ```
#     expect: "[10, 8, 2]"
#     notes: "`(sub - 1) & mask` jumps to the next smaller submask, so this visits every
#       non-empty submask in decreasing order (add 0 for the empty one); O(3**n) over
#       all masks."
#   - id: count-bits-dp
#     title: Count bits of 0..n with DP
#     prompt: Build `dp` where `dp[i]` is the number of set bits in `i`, for `i` from 0
#       to `n`, reusing `dp[i >> 1]`.
#     check: "dp == [0, 1, 1, 2, 1, 2, 2, 3, 1]"
#     notes: "`i >> 1` drops the last bit, whose value is `i & 1`; O(n). The other form
#       is `dp[i & (i - 1)] + 1`."
#   - id: shifts
#     title: Multiply and divide by powers of two
#     difficulty: easy
#     prompt: Multiply `x` by 8 and floor-divide it by 4, as a tuple, using shifts only.
#     expect: "(104, 3)"
#     notes: "`x << k` is `x * 2**k` and `x >> k` is `x // 2**k`, which floors, so
#       -13 >> 2 is -4."
#   - id: full-mask
#     title: Mask of the lowest n bits (shift precedence)
#     drill_type: fix
#     difficulty: hard
#     prompt: |-
#       `full` should have the lowest `n` bits set (all `n` items chosen), but for
#       `n = 5` it is 16. Fix it.
#       ```python
#       full = 1 << n - 1
#       ```
#     check: "full == 31"
#     notes: "`-` binds tighter than `<<`, so `1 << n - 1` is `1 << (n - 1)`; write
#       `(1 << n) - 1`. A bitmask DP is done when its mask equals this."
#   - id: letter-mask
#     title: Letters of a word as a bitmask
#     prompt: Build `mask`, a 26-bit set of the letters in `s` (bit 0 for `'a'`), so a
#       repeated letter counts once.
#     check: "mask == 0b111000"
#     notes: OR is idempotent, so repeats don't matter (`+=` would add them twice). Two
#       words share a letter exactly when `m1 & m2` is nonzero.
# ---
from functools import reduce
from operator import xor

# @item operators
(2, 7, 5, -7, 24, 3)

# @item test-bits
# @setup
x, n = 0b10110, 5
# @answer
[i for i in range(n) if x & (1 << i)]

# @item set-clear-toggle
# @setup
x, i, j, k = 0b10010, 2, 4, 1
# @answer
x |= 1 << i
x &= ~(1 << j)
x ^= 1 << k

# @item drop-lowest-bit
# @setup
nums = [12, 7, 8]
# @answer
[x & (x - 1) for x in nums]

# @item lowest-bit
# @setup
x = 0b101100
# @answer
x & -x
# @alt
x & (~x + 1)

# @item bit-count
# @setup
nums = [0, 5, 7, 8]
# @answer
counts = [x.bit_count() for x in nums]

# @item power-of-two
# @setup
nums = [1, 6, 16, 0, 64, -8, 12]
# @answer
[n for n in nums if n > 0 and n & (n - 1) == 0]
# @alt
[n for n in nums if n > 0 and not n & (n - 1)]

# @item xor-single
# @setup
nums = [4, 1, 2, 1, 2]
# @answer
res = 0
for x in nums:
    res ^= x
# @alt
res = reduce(xor, nums)

# @item xor-swap
# @setup
a, b = 6, 9
# @answer
a ^= b
b ^= a
a ^= b

# @item subsets-by-mask
# @setup
nums = ["a", "b", "c"]
n = len(nums)
# @answer
res = []
for mask in range(1 << n):
    res.append([nums[i] for i in range(n) if mask & (1 << i)])
# @alt
res = [[nums[i] for i in range(n) if mask & (1 << i)] for mask in range(1 << n)]

# @item submasks
[10, 8, 2]

# @item count-bits-dp
# @setup
n = 8
# @answer
dp = [0] * (n + 1)
for i in range(1, n + 1):
    dp[i] = dp[i >> 1] + (i & 1)

# @item shifts
# @setup
x = 13
# @answer
(x << 3, x >> 2)

# @item full-mask
# @setup
n = 5
# @answer
full = (1 << n) - 1
# @alt
full = 2**n - 1

# @item letter-mask
# @setup
s = "feed"
# @answer
mask = 0
for c in s:
    mask |= 1 << (ord(c) - ord("a"))

# @tests
