# ---
# id: py.str-translate-split
# title: translate, maxsplit and partition
# kind: idiom
# topics: [strings-builtin, string]
# structures: [string]
# difficulty: easy
# sources: [core]
# related: [py.strings-math]
# items:
#   - id: translate
#     title: Map and delete characters with translate
#     complexity: {time: "O(n)", space: "O(n)"}
#     notes: str.maketrans(src, dst) maps each char of src to the char at the same index
#       of dst (equal lengths); its third argument lists chars to delete. translate also
#       takes a dict keyed by ord(c), where a value of None deletes the char.
#   - id: split-partition
#     title: split with maxsplit, rsplit and partition
#     tags: [gotcha]
#     blanks: [maxsplit=1, "rsplit(\".\", 1)", partition]
#     notes: maxsplit=1 stops after the first cut, so the rest stays whole; rsplit cuts
#       from the right. partition always returns three parts (sep is "" when the
#       separator is missing), so unpacking it never raises, unlike split.
# ---
import string

text = "Hello, World!"
strand = "ATTGC"
card = "4111-2222"
log_line = "WARN disk almost full"
filename = "backup.tar.gz"
pair = "query=a=b"
addr = "localhost"

# @item translate
clean = text.translate(str.maketrans("", "", string.punctuation)).lower()
paired = strand.translate(str.maketrans("ATGC", "TACG"))  # @blank
masked = card.translate({ord(d): "*" for d in string.digits})
no_dash = card.translate({ord("-"): None})

# @item split-partition
level, msg = log_line.split(maxsplit=1)
stem, ext = filename.rsplit(".", 1)
key, _, value = pair.partition("=")
host, sep, port = addr.partition(":")


# @tests
def test_translate():
    assert clean == "hello world"
    assert paired == "TAACG"
    assert masked == "****-****"
    assert no_dash == "41112222"
    assert "".translate(str.maketrans("a", "b")) == ""
    assert "abc".translate(str.maketrans("", "", "xyz")) == "abc"
    try:
        str.maketrans("ab", "x")
        raised = False
    except ValueError:
        raised = True
    assert raised


def test_split_partition():
    assert (level, msg) == ("WARN", "disk almost full")
    assert (stem, ext) == ("backup.tar", "gz")
    assert filename.split(".", 1) == ["backup", "tar.gz"]
    assert (key, value) == ("query", "a=b")
    assert (host, sep, port) == ("localhost", "", "")
    assert "a:b".partition(":") == ("a", ":", "b")
    assert "a:b:c".rpartition(":") == ("a:b", ":", "c")
    try:
        h, p = addr.split(":")
        raised = False
    except ValueError:
        raised = True
    assert raised
