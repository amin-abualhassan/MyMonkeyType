# ---
# id: py.fast-input
# title: Fast input from sys.stdin
# kind: idiom
# topics: [io]
# difficulty: easy
# sources: [core]
# items:
#   - id: readline
#     title: Line by line with sys.stdin.readline
#     topics: [io, parsing]
#     structures: [adjacency-list]
#     tags: [gotcha]
#     blanks: [input = stream.readline]
#     notes: input = stream.readline shadows the slow built-in inside the function. Each
#       line keeps its trailing newline, which int() and split() ignore but string
#       compares don't, so strip text lines. Taking the stream as a parameter lets tests
#       pass io.StringIO.
#   - id: read-all
#     title: Every token at once with sys.stdin.read().split()
#     topics: [io, parsing]
#     structures: [iterator]
#     blanks: [iter(stream.read().split())]
#     notes: read().split() cuts the whole input on any whitespace, so line breaks stop
#       mattering; walk the tokens with next(it). For huge inputs use
#       sys.stdin.buffer.read(), whose bytes tokens int() still accepts.
# ---
import io
import sys
from typing import TextIO


# @item readline
def read_graph(stream: TextIO = sys.stdin) -> list[list[int]]:
    input = stream.readline
    n, m = map(int, input().split())
    adj = [[] for _ in range(n)]
    for _ in range(m):
        u, v = map(int, input().split())
        adj[u].append(v)
        adj[v].append(u)
    return adj


# @item read-all
def read_cases(stream: TextIO = sys.stdin) -> list[list[int]]:
    it = iter(stream.read().split())
    t = int(next(it))
    cases = []
    for _ in range(t):
        n = int(next(it))
        cases.append([int(next(it)) for _ in range(n)])
    return cases


# @tests
def test_readline():
    assert read_graph(io.StringIO("3 2\n0 1\n1 2\n")) == [[1], [0, 2], [1]]
    assert read_graph(io.StringIO("2 0\n")) == [[], []]
    assert read_graph(io.StringIO("1 1\n0 0\n")) == [[0, 0]]
    stream = io.StringIO("4 1\n2 3\nextra\n")
    assert read_graph(stream) == [[], [], [3], [2]]
    assert stream.readline() == "extra\n"
    assert stream.readline() == ""
    assert read_graph.__defaults__ == (sys.stdin,)


def test_read_all():
    assert read_cases(io.StringIO("2\n3\n1 2\n3\n0\n")) == [[1, 2, 3], []]
    assert read_cases(io.StringIO("1 4 -5 6 7 8")) == [[-5, 6, 7, 8]]
    assert read_cases(io.StringIO("0\n")) == []
    assert int(b"42") == 42
    try:
        read_cases(io.StringIO("1\n3\n1 2\n"))
        raised = False
    except StopIteration:
        raised = True
    assert raised
