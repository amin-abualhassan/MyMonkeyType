# ---
# id: gotcha.string-join
# title: Build strings with a list and join, not += in a loop
# kind: gotcha
# topics: [string, strings-builtin]
# structures: [string, list]
# difficulty: easy
# sources: [core]
# tags: [join, immutability]
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: Write remove_vowels(s) that returns s without its lowercase vowels,
#   collecting the kept characters in a list and joining them once at the end.
# notes: Strings are immutable, so s += ch builds a new string and copies everything
#   so far: O(n^2) over a loop. Append pieces to a list and "".join them once.
# ---


# @type-start
def remove_vowels(s: str) -> str:
    res = []
    for ch in s:
        if ch not in "aeiou":
            res.append(ch)
    return "".join(res)


# @type-end


# @tests
def test_remove_vowels():
    assert remove_vowels("interview") == "ntrvw"
    assert remove_vowels("") == ""
    assert remove_vowels("aeiou") == ""
    assert remove_vowels("rhythm") == "rhythm"


def test_the_trap_it_avoids():
    s = ""
    versions = []
    for ch in "abcde":
        s += ch
        versions.append(s)
    assert len({id(v) for v in versions}) == 5
    assert sum(len(v) for v in versions) == 1 + 2 + 3 + 4 + 5
    raised = False
    try:
        s[0] = "z"
    except TypeError:
        raised = True
    assert raised
