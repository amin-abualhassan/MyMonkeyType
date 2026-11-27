# ---
# id: lc.encode-and-decode-strings
# title: Encode and Decode Strings
# kind: problem
# topics: [string, design, serialization]
# structures: [string, list]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 271, slug: encode-and-decode-strings}
# complexity: {time: "O(total length)", space: "O(total length)"}
# prompt: Write encode, which packs a list of strings into a single string, and decode,
#   which turns that string back into exactly the original list. The strings may hold
#   any character, digits and '#' included, and may be empty.
# notes: Prefix each string with its length and a '#'. Decoding reads digits up to the
#   first '#' and then takes exactly that many characters, so a '#' or a digit inside
#   a string is never mistaken for a separator.
# ---
import random
from typing import List


# @prefill-start
class Codec:
    # @prefill-end
    # @type-start
    def encode(self, strs: List[str]) -> str:
        return "".join(f"{len(s)}#{s}" for s in strs)  # @blank

    def decode(self, s: str) -> List[str]:
        res = []
        i = 0
        while i < len(s):
            j = i
            while s[j] != "#":
                j += 1
            length = int(s[i:j])
            res.append(s[j + 1 : j + 1 + length])  # @blank
            i = j + 1 + length
        return res


# @type-end


# @tests
def roundtrip(strs):
    codec = Codec()
    encoded = codec.encode(strs)
    assert isinstance(encoded, str)
    return Codec().decode(encoded)


def test_examples():
    assert roundtrip(["hi", "there"]) == ["hi", "there"]
    assert roundtrip(["12#ab", "#", "3#"]) == ["12#ab", "#", "3#"]
    assert roundtrip(["a" * 15, "b"]) == ["a" * 15, "b"]


def test_empty_cases():
    assert roundtrip([]) == []
    assert roundtrip([""]) == [""]
    assert roundtrip(["", ""]) == ["", ""]
    assert roundtrip(["", "x", ""]) == ["", "x", ""]


def test_random_roundtrip():
    rng = random.Random(271)
    for _ in range(300):
        strs = [
            "".join(rng.choice("ab#1 9") for _ in range(rng.randint(0, 12)))
            for _ in range(rng.randint(0, 5))
        ]
        assert roundtrip(strs) == strs
