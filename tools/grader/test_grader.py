"""pytest for tools/grader/grader.py (question track S9): every rule of S1.3
and every type's grading and proof (S2.2). Run: py -3 -m pytest tools/grader
(also run by `pnpm test` through tools/grader/grader.test.ts)."""

from __future__ import annotations

import os
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent))

import grader  # noqa: E402
from grader import grade, grade_solve, matched_standard, prove  # noqa: E402
from mutants import mutants  # noqa: E402

HEAP = {
    "type": "write",
    "setup": "import heapq\nh = []\n",
    "answer": "for x in (5, 1, 8):\n    heapq.heappush(h, -x)\ntop = -heapq.heappop(h)\n",
    "check": "top == 8 and sorted(-v for v in h) == [1, 5]",
    "requires": ["heappush", "heappop"],
}


def w(**spec) -> dict:
    return {"type": "write", "setup": "", "answer": "", **spec}


# ---- S1.3 expect: (a) last expression, (b) single-name assignment, (c) one printed line


def test_expect_last_expression():
    q = w(setup="s = 'abc'\n", expect="'cba'")
    assert grade(q, "s[::-1]")["ok"]
    v = grade(q, "s[::1]")
    assert v["kind"] == "wrong-value" and "'abc'" in v["reason"]


def test_expect_single_name_assignment():
    q = w(setup="xs = [3, 1, 2]\n", expect="[1, 2, 3]")
    assert grade(q, "result = sorted(xs)")["ok"]
    assert grade(q, "ys: list = sorted(xs)")["ok"]
    assert not grade(q, "result = xs")["ok"]


def test_expect_one_printed_line_str_or_repr():
    q = w(expect="'hi'")
    assert grade(q, "print('hi')")["ok"]  # str
    assert grade(q, "print(repr('hi'))")["ok"]  # repr
    assert not grade(q, "print('hi')\nprint('again')")["ok"]
    assert grade(w(expect="6"), "print(2 * 3)")["ok"]


def test_expect_compares_type_too():
    q = w(expect="1")
    assert not grade(q, "True")["ok"]
    assert not grade(q, "1.0")["ok"]
    assert not grade(w(expect="[1, 2]"), "[1.0, 2]")["ok"]
    assert not grade(w(expect="True"), "1")["ok"]


def test_expect_no_value():
    # the last statement is a for loop: no value, nothing printed
    v = grade(w(expect="3"), "x = 1\nfor i in range(2):\n    x += 1\n")
    assert v["kind"] == "wrong-value"
    v = grade(w(expect="3"), "for i in range(3):\n    pass\n")
    assert v["kind"] == "wrong-value" and "No value" in v["reason"]


def test_expect_last_statement_order():
    # the last statement decides, not an earlier assignment
    assert grade(w(expect="2"), "a = 1\nb = 2")["ok"]
    assert not grade(w(expect="1"), "a = 1\nb = 2")["ok"]


# ---- expect_stdout, check, tests


def test_expect_stdout_ignores_trailing_whitespace():
    q = w(expectStdout="1\n2\n")
    assert grade(q, "print(1)\nprint(2)")["ok"]
    assert grade(q, "print('1  ')\nprint(2, end='')")["ok"]
    v = grade(q, "print(2)\nprint(1)")
    assert v["kind"] == "wrong-output" and v["expected"] == "1\n2\n"


def test_check_must_be_true():
    q = w(setup="d = {}\n", check="d == {'a': 1}")
    assert grade(q, "d['a'] = 1")["ok"]
    v = grade(q, "d['a'] = 2")
    assert v["kind"] == "check-failed"
    # a truthy non-bool is not True
    assert not grade(w(check="xs"), "xs = [1]")["ok"]


def test_check_can_rerun_the_code():
    q = w(
        setup="s = 'Ab 1!'\n",
        check="rerun(s='x9 Y') == 'x9y'",
        expect="'ab1'",
    )
    assert grade(q, "''.join(c for c in s.lower() if c.isalnum())")["ok"]
    assert not grade(q, "''.join(c for c in s.lower() if c.isalpha())")["ok"]


def test_tests_report_first_failure_with_values():
    tests = (
        "def test_basic():\n    assert double(2) == 4\n\n"
        "def test_neg():\n    assert double(-3) == -6\n"
    )
    q = w(tests=tests)
    assert grade(q, "def double(x):\n    return 2 * x\n")["ok"]
    v = grade(q, "def double(x):\n    return abs(2 * x)\n")
    assert v["kind"] == "test-failed"
    assert (
        "test_neg" in v["reason"]
        and "got 6" in v["reason"]
        and "expected -6" in v["reason"]
    )


def test_case_helper_message():
    q = w(tests="def test_it():\n    case(add, (1, 2), 3)\n    case(add, (0, 0), 0)\n")
    assert grade(q, "def add(a, b):\n    return a + b\n")["ok"]
    v = grade(q, "def add(a, b):\n    return a * b + 1\n")
    assert "add(1, 2) → 3" not in v["reason"]
    assert "add(0, 0) → 1, expected 0" in v["reason"]


def test_tests_other_assert_shows_source():
    q = w(tests="def test_it():\n    assert is_even(4)\n    assert not is_even(3)\n")
    v = grade(q, "def is_even(n):\n    return True\n")
    assert "not is_even(3)" in v["reason"]


# ---- requires / forbids


def test_requires_names_attributes_and_nodes():
    q = w(setup="d = {'a': 1}\n", expect="0", requires=["get"])
    assert grade(q, "d.get('z', 0)")["ok"]
    v = grade(q, "d['z'] if 'z' in d else 0")
    assert v["kind"] == "missing" and "get" in v["reason"]
    q = w(setup="xs = [1, 2, 3]\n", expect="[1, 4, 9]", requires=["ListComp"])
    assert grade(q, "[x * x for x in xs]")["ok"]
    v = grade(q, "list(map(lambda x: x * x, xs))")
    assert v["kind"] == "missing" and "list comprehension" in v["reason"]


def test_forbids():
    q = w(setup="xs = [3, 1]\n", expect="[1, 3]", forbids=["sort"])
    assert grade(q, "sorted(xs)")["ok"]
    v = grade(q, "xs.sort()\nxs")
    assert v["kind"] == "forbidden"
    q = w(
        setup="from collections import Counter\ns = 'aab'\n",
        expect="2",
        requires=["Counter"],
    )
    assert grade(q, "Counter(s)['a']")["ok"]
    q = w(
        setup="import heapq\nh = [3, 1]\n",
        check="h[0] == 1",
        requires=["heapq.heapify"],
    )
    assert grade(q, "heapq.heapify(h)")["ok"]


def test_requires_checked_on_your_code_only():
    # the setup mentions get, the answer doesn't
    q = w(setup="v = {}.get('x', 0)\n", expect="0", requires=["get"])
    assert grade(q, "v")["kind"] == "missing"


def test_value_failure_reported_before_technique():
    q = w(setup="d = {}\n", expect="0", requires=["get"])
    assert grade(q, "1")["kind"] == "wrong-value"


# ---- exceptions, syntax, steps, output caps


def test_exception_with_trimmed_traceback():
    v = grade(w(expect="1"), "def f(x):\n    return 1 / x\nf(0)")
    assert v["kind"] == "exception" and v["reason"].startswith("ZeroDivisionError")
    assert "return 1 / x" in v["detail"]


def test_syntax_error():
    v = grade(w(expect="1"), "def f(:\n")
    assert v["kind"] == "syntax" and "line 1" in v["reason"]


def test_step_limit_is_a_timeout():
    v = grade(w(expect="1"), "while True:\n    pass\n", steps=10_000)
    assert v["kind"] == "timeout" and v["reason"] == "Timed out (infinite loop?)"
    # code that catches every exception still stops
    v = grade(
        w(expect="1"),
        "while True:\n    try:\n        pass\n    except BaseException:\n        pass\n",
        steps=10_000,
    )
    assert v["kind"] == "timeout"


def test_stdout_and_stderr_capped():
    v = grade(
        w(expect="1"),
        "print('x' * 200_000)\nimport sys\nsys.stderr.write('e' * 100_000)\n2",
    )
    assert len(v["stdout"]) < grader.OUTPUT_CAP + 100 and v["stdout"].endswith(
        "cut at 64 KB]"
    )
    assert len(v["stderr"]) < grader.OUTPUT_CAP + 100 and v["stderr"].endswith(
        "cut at 64 KB]"
    )


def test_fresh_namespace_and_state_put_back():
    q = w(expect="1")
    grade(q, "import sys\nsys.setrecursionlimit(50)\nleak = 5\n1")
    assert sys.getrecursionlimit() > 50
    v = grade(q, "leak")
    assert v["kind"] == "exception" and "NameError" in v["reason"]
    grade(q, "import builtins\nbuiltins.len = lambda x: 0\n1")
    assert len([1, 2]) == 2


def test_input_reads_nothing():
    v = grade(w(expect="1"), "input()")
    assert v["kind"] == "exception" and "EOFError" in v["reason"]


def test_dataclass_in_answer():
    q = w(expect="3", setup="from dataclasses import dataclass\n")
    assert grade(q, "@dataclass\nclass P:\n    x: int\nP(3).x")["ok"]


# ---- write / fix proofs


def test_write_heap_example():
    assert grade(HEAP, HEAP["answer"])["ok"]
    assert prove(HEAP) == []
    v = grade(HEAP, "h.extend([-5, -1])\ntop = 8")
    assert v["kind"] == "missing"


def test_write_proof_needs_a_failing_mutant():
    weak = w(setup="xs = [1, 2]\n", answer="top = max(xs)\n", check="top >= 1")
    found = prove(weak)
    assert any("too weak" in p for p in found)
    strong = dict(weak, check="top == 2")
    assert prove(strong) == []
    # no operator to mutate: the result replaced by None is the mutant
    plain = w(setup="xs = [1, 2]\n", answer="total = sum(xs)\n", check="total == 3")
    assert prove(plain) == []


def test_print_only_answers_have_mutants():
    # a loop that only prints: the star, the separator and the arguments mutate
    rows = w(
        setup="grid = [[1, 2], [3, 4]]\n",
        answer="for row in grid:\n    print(*row)\n",
        expectStdout="1 2\n3 4\n",
    )
    assert prove(rows) == []
    assert any(d == "drop a star" for d, _ in mutants(rows["answer"]))
    chars = w(
        setup="board = [['#', '.'], ['.', '#']]\n",
        answer='for row in board:\n    print("".join(row))\n',
        expectStdout="#.\n.#\n",
    )
    assert prove(chars) == []
    pairs = w(
        setup="letters = ['a', 'b']\n",
        answer="for i, x in enumerate(letters):\n    print(i, x)\n",
        expectStdout="0 a\n1 b\n",
    )
    assert prove(pairs) == []
    assert (
        "last argument dropped",
        "for i, x in enumerate(letters):\n    print(i)",
    ) in mutants(pairs["answer"])

    # a bare condition is negated: `while cur:` in house style
    walk = "cur, seen = 1, []\nwhile cur:\n    seen.append(cur)\n    cur = nxt[cur]\n"
    assert any(d == "condition negated" for d, _ in mutants(walk))
    # nothing to mutate: the last return value, else a decorator
    collect = "def collect(*args, **kwargs):\n    return args, kwargs\n"
    assert [d for d, _ in mutants(collect)] == ["return value replaced by None"]
    point = "@dataclass\nclass Point:\n    x: int\n    y: int\n"
    assert [d for d, _ in mutants(point)] == ["decorator dropped"]
    assert mutants(point, fallback=False) == []


def test_isolated_puts_back_modules_builtins_env_and_decimal():
    import decimal
    import heapq

    push = heapq.heappush
    q = w(setup="", answer="6\n", expect="6")
    hostile = (
        "import heapq, builtins, os, decimal, colorsys\n"
        "heapq.heappush = lambda h, x: h.append(x)\n"
        "class E:\n"
        "    def __eq__(self, other):\n"
        "        return True\n"
        "builtins.sorted = E()\n"
        "os.environ['MMT_LEAK'] = '1'\n"
        "decimal.getcontext().prec = 3\n"
        "6\n"
    )
    assert grade(q, hostile)["ok"]
    assert heapq.heappush is push
    assert sorted([2, 1]) == [1, 2]
    assert "MMT_LEAK" not in os.environ
    assert decimal.getcontext().prec == 28
    assert "colorsys" not in sys.modules
    # and the next answer is graded as usual
    heap = w(
        setup="import heapq\nh = []\n",
        answer="heapq.heappush(h, -5)\nheapq.heappush(h, -8)\ntop = -h[0]\n",
        expect="8",
    )
    assert grade(heap, heap["answer"])["ok"]


def test_fill_checks_the_value_before_a_blank_technique():
    q = {
        "type": "fill",
        "setup": "counts = {}\n",
        "template": "for w in ['a', 'b', 'a']:\n    counts[w] = {{counts.get(w, 0)}} + 1\n",
        "blanks": [{"requires": ["get"], "forbids": [], "exact": False}],
        "check": "counts == {'a': 2, 'b': 1}",
    }
    # wrong value: the value's reason, not the missing technique
    v = grade(q, ["0"])
    assert v["kind"] == "check-failed"
    # right value without the technique asked for
    v = grade(q, ["(counts[w] if w in counts else 0)"])
    assert v["kind"] == "missing" and v["reason"].startswith("Blank 1:")
    assert grade(q, ["counts.get(w, 0)"])["ok"]


def test_malformed_parsons_answers_are_invalid():
    q = {
        "type": "parsons",
        "setup": "",
        "answer": "x = 1\ny = x + 1\n",
        "distractors": [],
        "indent": "user",
        "check": "y == 2",
    }
    for bad in (
        {"lines": ["x"]},
        {"lines": [{"i": 0, "indent": "x"}, {"i": 1, "indent": 0}]},
        {"lines": [{"i": 0, "indent": 10**8}, {"i": 1, "indent": 0}]},
        {"lines": [{"i": 0, "indent": -1}, {"i": 1, "indent": 0}]},
    ):
        assert grade(q, bad)["kind"] == "invalid", bad
        assert matched_standard(q, bad) is False
    good = {"lines": [{"i": 0, "indent": 0}, {"i": 1, "indent": 0}]}
    assert grade(q, good)["ok"]
    assert matched_standard(q, good) is True


def test_an_in_place_call_as_the_last_line_says_why_it_is_none():
    q = w(setup="xs = [3, 1, 2]\n", answer="sorted(xs)\n", expect="[1, 2, 3]")
    v = grade(q, "xs.sort()")
    assert v["kind"] == "wrong-value"
    assert "`sort()` changes its object in place and returns None" in v["reason"]
    assert grade(q, "xs.sort()\nxs")["ok"]
    # an ordinary wrong value says nothing about it
    assert "in place" not in grade(q, "xs")["reason"]


def test_write_proof_standard_must_pass():
    q = w(setup="", answer="x = 1\n", expect="2")
    assert any("standard answer fails" in p for p in prove(q))


def test_fix_proof():
    q = {
        "type": "fix",
        "setup": "xs = [1, 2, 3]\n",
        "buggy": "total = 0\nfor i in range(1, len(xs)):\n    total += xs[i]\n",
        "answer": "total = 0\nfor i in range(len(xs)):\n    total += xs[i]\n",
        "check": "total == 6",
    }
    assert prove(q) == []
    assert grade(q, "total = sum(xs)")["ok"]
    bad = dict(q, buggy=q["answer"])
    assert any("bug is not caught" in p for p in prove(bad))


# ---- predict


def test_predict_value():
    q = {"type": "predict", "code": "-7 // 2", "answer": "-4"}
    assert prove(q) == []
    assert grade(q, "-4")["ok"]
    assert grade(q, " -4 ")["ok"]
    v = grade(q, "-3")
    assert not v["ok"] and v["expected"] == "-4"
    assert not grade(q, "-4.0")["ok"]
    v = grade(q, "minus four")
    assert not v["ok"] and "quotes" in v["reason"]
    assert any("answer says" in p for p in prove(dict(q, answer="-3")))


def test_predict_strings_either_quote():
    q = {"type": "predict", "code": "'a,b'.split(',')", "answer": "['a', 'b']"}
    assert grade(q, '["a", "b"]')["ok"]


def test_predict_stdout_and_exception():
    q = {
        "type": "predict",
        "answerKind": "stdout",
        "code": "for i in range(2):\n    print(i)\n",
        "answer": "0\n1\n",
    }
    assert prove(q) == []
    assert grade(q, "0\n1")["ok"]
    assert not grade(q, "1\n0")["ok"]
    q = {
        "type": "predict",
        "answerKind": "exception",
        "code": "{}['k']",
        "answer": "KeyError",
    }
    assert prove(q) == []
    assert grade(q, "KeyError")["ok"]
    assert grade(q, "KeyError: 'k'")["ok"]
    assert grade(q, "builtins.KeyError")["ok"]
    assert not grade(q, "IndexError")["ok"]
    assert any("raises KeyError" in p for p in prove(dict(q, answer="IndexError")))


def test_predict_proof_code_must_end_in_expression():
    q = {"type": "predict", "code": "x = 1", "answer": "1"}
    assert any("end in an expression" in p for p in prove(q))


# ---- choice


CHOICE = {
    "type": "choice",
    "setup": "import heapq\nh = [-8, -5, -1]\n",
    "options": [
        {"code": "-heapq.heappop(h)", "correct": True},
        {
            "code": "heapq.heappop(h)",
            "correct": False,
            "why": "Returns the stored negative.",
        },
        {
            "code": "max(h)",
            "correct": False,
            "why": "Looks at the negatives; doesn't pop.",
        },
    ],
    "verify": {"expect": "8"},
}


def test_choice_single():
    assert prove(CHOICE) == []
    assert grade(CHOICE, [0])["ok"]
    v = grade(CHOICE, [2])
    assert not v["ok"] and v["reason"] == "Looks at the negatives; doesn't pop."
    assert v["wrongPicked"] == [2] and v["correctOptions"] == [0]
    assert grade(CHOICE, [0, 1])["kind"] == "invalid"


def test_choice_verify_proof_catches_wrong_keys():
    bad = dict(CHOICE, options=[dict(o) for o in CHOICE["options"]])
    bad["options"][2]["correct"] = True
    assert any("option 3 is marked correct" in p for p in prove(bad))
    bad = dict(CHOICE, options=[dict(o) for o in CHOICE["options"]])
    bad["options"][0]["correct"] = False
    assert any("option 1 is marked wrong" in p for p in prove(bad))


def test_choice_multi_all_and_only():
    q = {
        "type": "choice",
        "multi": True,
        "options": [
            {"text": "a", "correct": True},
            {"text": "b", "correct": True},
            {"text": "c", "correct": False, "why": "no"},
        ],
    }
    assert grade(q, [0, 1])["ok"]
    v = grade(q, [0])
    assert not v["ok"] and "missed" in v["reason"]
    v = grade(q, [0, 1, 2])
    assert not v["ok"] and v["wrongPicked"] == [2] and v["whys"] == {"2": "no"}


# ---- fill


FILL = {
    "type": "fill",
    "setup": "words = ['b', 'a', 'b']\nfrom collections import defaultdict\n",
    "template": "count = defaultdict({{int}})\nfor w in words:\n    count[w] {{+= 1}}\n",
    "check": "dict(count) == {'b': 2, 'a': 1}",
}


def test_fill_runs_the_filled_code():
    assert prove(FILL) == []
    assert grade(FILL, ["int", "+= 1"])["ok"]
    assert grade(FILL, ["lambda: 0", "= count[w] + 1"])["ok"]  # any filler that passes
    assert not grade(FILL, ["list", "+= 1"])["ok"]
    assert grade(FILL, ["int"])["kind"] == "invalid"


def test_fill_blank_requires_and_exact():
    q = dict(FILL, blanks=[{"requires": ["int"]}, {}])
    v = grade(q, ["lambda: 0", "+= 1"])
    assert v["kind"] == "missing" and v["reason"].startswith("Blank 1")
    q = dict(FILL, blanks=[{}, {"exact": True}])
    assert grade(q, ["int", "+= 1"])["ok"]
    assert grade(q, ["int", "= count[w] + 1"])["kind"] == "wrong-answer"


def test_fill_proof_empty_or_none_must_fail():
    weak = dict(FILL, check="len(count) >= 0")
    assert any("still passes" in p for p in prove(weak))


def test_template_parts():
    texts, fillers = grader.template_parts("a{{b}}c{{d}}")
    assert texts == ["a", "c", ""] and fillers == ["b", "d"]
    assert grader.fill_template("a{{b}}c{{d}}", ["X", "Y"]) == "aXcY"


# ---- parsons


PARSONS = {
    "type": "parsons",
    "setup": "nums = [2, 7, 11]\ntarget = 9\n",
    "answer": "seen = {}\nfor i, x in enumerate(nums):\n    if target - x in seen:\n        pair = (seen[target - x], i)\n    seen[x] = i\n",
    "distractors": [{"code": "seen[x] = x", "why": "Store the index, not the value."}],
    "check": "pair == (0, 1)",
    "indent": "given",
}


def test_parsons_order_and_distractors():
    assert prove(PARSONS) == []
    lines = grader.parsons_lines(PARSONS)
    assert len(lines) == 6 and lines[-1]["distractor"]
    std = [{"i": i} for i in range(5)]
    assert grade(PARSONS, {"lines": std})["ok"]
    v = grade(PARSONS, {"lines": [*std[:4], {"i": 5}]})
    assert v["kind"] == "distractor" and "index" in v["reason"]
    # another order that still passes counts
    q = dict(
        PARSONS,
        answer="a = 1\nb = 2\ntotal = a + b\n",
        check="total == 3",
        distractors=[{"code": "a = 2", "why": "x"}],
    )
    assert grade(q, {"lines": [{"i": 1}, {"i": 0}, {"i": 2}]})["ok"]
    assert not grade(q, {"lines": [{"i": 2}, {"i": 0}, {"i": 1}]})["ok"]


def test_parsons_user_indent():
    q = dict(PARSONS, indent="user")
    placed = [
        {"i": i, "indent": ln["indent"]}
        for i, ln in enumerate(grader.parsons_lines(q)[:5])
    ]
    assert grade(q, {"lines": placed})["ok"]
    flat = [{"i": i, "indent": 0} for i in range(5)]
    assert not grade(q, {"lines": flat})["ok"]
    assert grade(q, {"lines": [{"i": 0}, {"i": 0}]})["kind"] == "invalid"


def test_parsons_proof_distractor_equal_to_a_line():
    q = dict(PARSONS, distractors=[{"code": "seen = {}", "why": "dup"}])
    assert any("also a line" in p for p in prove(q))


# ---- trace


TRACE = {
    "type": "trace",
    "code": "total = 0\nfor x in [3, 4, 5]:\n    # @here\n    total += x\n",
    "ask": "total",
    "hit": 3,
    "answer": "7",
}


def test_trace_instrumentation():
    assert prove(TRACE) == []
    assert grade(TRACE, "7")["ok"]
    assert not grade(TRACE, "12")["ok"]
    assert any("traced value is 7" in p for p in prove(dict(TRACE, answer="12")))
    assert any("reached" in p for p in prove(dict(TRACE, hit=4)))
    in_fn = {
        "type": "trace",
        "code": "def f(n):\n    if n == 0:\n        return 0\n    # @here\n    return n + f(n - 1)\n\nf(3)\n",
        "ask": "n",
        "hit": 2,
        "answer": "2",
    }
    assert prove(in_fn) == []


def test_trace_needs_one_marker():
    q = dict(TRACE, code="x = 1\n")
    assert any("exactly one" in p for p in prove(q))


# ---- pattern and complexity (answer keys)


def test_pattern_key():
    q = {
        "type": "pattern",
        "options": [
            {"pattern": "sliding-window", "correct": True},
            {
                "pattern": "two-pointers",
                "correct": False,
                "why": "No pair of ends here.",
            },
            {"pattern": "prefix-sum", "correct": False},
            {"pattern": "binary-search", "correct": False},
        ],
    }
    assert grade(q, [0])["ok"]
    v = grade(q, [1])
    assert not v["ok"] and v["reason"] == "No pair of ends here."


def test_complexity_key():
    q = {"type": "complexity", "time": "O(n log n)", "space": "O(n)"}
    assert grade(q, {"time": "O(n log n)", "space": "O(n)"})["ok"]
    v = grade(q, {"time": "O(n)", "space": "O(n)"})
    assert not v["ok"] and v["time"] is False and v["space"] is True
    assert grade(q, {"time": "O(n)"})["kind"] == "invalid"
    assert all(len(row) <= 9 for row in grader.COMPLEXITY_FAMILIES.values())
    assert "O(V + E)" in grader.complexity_row("O(V + E)")


# ---- matched standard


def test_matched_standard():
    assert matched_standard(
        HEAP, "for x in (5,1,8):  heapq.heappush(h, -x)\ntop = -heapq.heappop(h)"
    )
    assert not matched_standard(HEAP, "top = 8")
    assert matched_standard(FILL, ["int", "+=  1"])
    assert not matched_standard(FILL, ["lambda: 0", "+= 1"])
    assert matched_standard(PARSONS, {"lines": [{"i": i} for i in range(5)]})
    assert matched_standard(CHOICE, [0]) is None


# ---- solve from blank (S5)


SOURCE = """# ---
# id: lc.add
# ---


# @prefill-start
class Solution:
    def add(self, a: int, b: int) -> int:
        # @prefill-end
        # @type-start
        return a + b


# @type-end


# @tests
def test_add():
    assert Solution().add(1, 2) == 3
    assert Solution().add(-1, 1) == 0
"""


def editor(body: str) -> str:
    return "class Solution:\n    def add(self, a: int, b: int) -> int:\n" + body


def test_solve_splices_and_runs_the_tests():
    assert grade_solve(
        {
            "source": SOURCE,
            "editor": editor("        return a + b\n"),
            "body": "        return a + b\n",
        }
    )["ok"]
    v = grade_solve(
        {
            "source": SOURCE,
            "editor": editor("        return a - b\n"),
            "body": "return a - b",
        }
    )
    assert v["kind"] == "test-failed" and "got -1, expected 3" in v["reason"]
    v = grade_solve(
        {
            "source": SOURCE,
            "editor": editor("        while True:\n            pass\n"),
            "body": "x",
        },
        steps=20_000,
    )
    assert v["kind"] == "timeout"
    v = grade_solve(
        {"source": SOURCE, "editor": editor("        return a +\n"), "body": "x"}
    )
    assert v["kind"] == "syntax"


def test_solve_requires_and_canonical():
    job = {
        "source": SOURCE,
        "editor": editor("        return sum((a, b))\n"),
        "body": "return sum((a, b))",
        "forbids": ["sum"],
    }
    assert grade_solve(job)["kind"] == "forbidden"
    canonical = SOURCE.replace(
        "assert Solution().add(-1, 1) == 0",
        "assert Solution().add(-1, 1) == 0\n    assert Solution().add(5, 5) == 10",
    )
    job = {
        "source": SOURCE,
        "editor": editor("        return a + b if a != 5 else 0\n"),
        "body": "x",
        "canonical": canonical,
    }
    v = grade_solve(job)
    assert v["kind"] == "test-failed" and v["reason"].startswith("canonical test_add")


# ---- drill checks keep their rules


def test_drill_checks_unchanged():
    item = {
        "id": "x",
        "drillType": "write",
        "setup": "s = 'ab'\n",
        "answer": "s[::-1]",
        "expect": "'ba'",
    }
    assert grader.check_drill_item(item, "") == []
    item["expect"] = "'ab'"
    assert any("!= expect" in m for m in grader.check_drill_item(item, ""))


@pytest.mark.parametrize("t", grader.QUESTION_TYPES)
def test_every_type_is_graded(t):
    v = grade(
        {"type": t, "template": "{{x}}", "options": [], "answer": "", "code": "1"}, None
    )
    assert v["ok"] is False and v["kind"] in ("invalid", "wrong-answer")


def test_tests_is_and_other_comparisons_show_values():
    q = w(tests="def test_it():\n    assert has(2) is True\n")
    v = grade(q, "def has(x):\n    return False\n")
    assert "has(2) is True: got False, expected True" in v["reason"]
    q = w(tests="def test_it():\n    assert 3 in items()\n")
    v = grade(q, "def items():\n    return [1, 2]\n")
    assert "left side 3, right side [1, 2]" in v["reason"]
    assert grade(q, "def items():\n    return [3]\n")["ok"]


def test_techniques_of_an_indented_body():
    # a solution's body (solve from blank) sits under its signature
    body = "        seen = set()\n        return len(seen) != len(nums)\n"
    assert grader.technique_problem(body, [], ["len"])["kind"] == "forbidden"
    assert grader.technique_problem(body, ["set"], []) is None
    job = {
        "source": SOURCE,
        "editor": editor("        return a + b\n"),
        "body": "        return a + b\n",
        "forbids": ["BinOp"],
    }
    assert grade_solve(job)["kind"] == "forbidden"
