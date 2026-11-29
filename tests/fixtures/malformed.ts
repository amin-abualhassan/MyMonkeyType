/**
 * Malformed snippet files shared by the parser unit tests and the TS/Python
 * cross-check. `line` is the 1-based line both parsers must report.
 */
export type MalformedCase = {
  name: string;
  file: string;
  text: string;
  line: number;
  /** substring of the TS error message */
  message: string;
};

const HEADER = [
  "# ---",
  "# id: algo.x",
  "# title: X",
  "# kind: algorithm",
  "# topics: [graph]",
  "# difficulty: easy",
  "# ---",
];
const BODY = [
  "x = 1",
  "",
  "",
  "# @tests",
  "def test_x():",
  "    assert x == 1",
  "",
];

function make(header: string[], body: string[] = BODY): string {
  return [...header, ...body].join("\n");
}

function withHeader(
  replace: Record<number, string | null>,
  extra: string[] = [],
): string[] {
  const out: string[] = [];
  HEADER.forEach((line, i) => {
    if (i in replace) {
      const r = replace[i];
      if (r !== null && r !== undefined) out.push(r);
    } else out.push(line);
  });
  out.splice(out.length - 1, 0, ...extra);
  return out;
}

import { MALFORMED_DRILLS } from "./drills.ts";

export const MALFORMED: MalformedCase[] = [
  ...MALFORMED_DRILLS,
  {
    name: "no header",
    file: "algorithms/a.py",
    text: "x = 1\n",
    line: 1,
    message: "must start",
  },
  {
    name: "unclosed header",
    file: "algorithms/a.py",
    text: "# ---\n# id: a\n",
    line: 1,
    message: "not closed",
  },
  {
    name: "header line without '# '",
    file: "algorithms/a.py",
    text: make(withHeader({ 1: "#id: algo.x" })),
    line: 2,
    message: "must start with '# '",
  },
  {
    name: "duplicate key",
    file: "algorithms/a.py",
    text: make(withHeader({}, ["# title: Y"])),
    line: 7,
    message: "duplicate header key",
  },
  {
    name: "unknown key",
    file: "algorithms/a.py",
    text: make(withHeader({}, ["# colour: red"])),
    line: 7,
    message: "unknown header key",
  },
  {
    name: "missing required key",
    file: "algorithms/a.py",
    text: make(withHeader({ 5: null })),
    line: 1,
    message: "difficulty",
  },
  {
    name: "invalid YAML",
    file: "algorithms/a.py",
    text: make(withHeader({ 4: "# topics: [graph" })),
    line: 5,
    message: "invalid YAML",
  },
  {
    name: "unknown vocabulary term",
    file: "algorithms/a.py",
    text: make(withHeader({ 4: "# topics: [graf]" })),
    line: 5,
    message: "unknown topics term",
  },
  {
    name: "kind does not match folder",
    file: "algorithms/a.py",
    text: make(withHeader({ 3: "# kind: pattern" })),
    line: 4,
    message: "kind must be 'algorithm'",
  },
  {
    name: "file outside a category folder",
    file: "a.py",
    text: make(HEADER),
    line: 1,
    message: "category folder",
  },
  {
    name: "missing @tests",
    file: "algorithms/a.py",
    text: make(HEADER, ["x = 1", ""]),
    line: 1,
    message: "missing '# @tests'",
  },
  {
    name: "continuation before any key",
    file: "algorithms/a.py",
    text: make(["# ---", "#   floating", ...HEADER.slice(1)]),
    line: 2,
    message: "continuation line",
  },
  {
    name: "unpaired type-start",
    file: "algorithms/a.py",
    text: make(HEADER, [
      "# @type-start",
      "x = 1",
      "",
      "",
      "# @tests",
      "def test_x():",
      "    assert x",
    ]),
    line: 8,
    message: "come as a pair",
  },
  {
    name: "prefill not directly before type-start",
    file: "algorithms/a.py",
    text: make(HEADER, [
      "# @prefill-start",
      "def f():",
      "# @prefill-end",
      "    pass",
      "# @type-start",
      "    return 1",
      "# @type-end",
      "",
      "",
      "# @tests",
      "def test_f():",
      "    assert f() is None",
    ]),
    line: 10,
    message: "directly followed",
  },
  {
    name: "item markers don't match items",
    file: "python/a.py",
    text: make(
      [
        "# ---",
        "# id: py.a",
        "# title: A",
        "# kind: idiom",
        "# topics: [array]",
        "# difficulty: easy",
        "# items:",
        "#   - {id: one, title: One}",
        "#   - {id: two, title: Two}",
        "# ---",
      ],
      [
        "# @item one",
        "a = 1",
        "# @item three",
        "b = 2",
        "",
        "",
        "# @tests",
        "def test_a():",
        "    assert a",
      ],
    ),
    line: 13,
    message: "does not match",
  },
  {
    name: "malformed marker",
    file: "algorithms/a.py",
    text: make(HEADER, [
      "# @typestart",
      "x = 1",
      "",
      "",
      "# @tests",
      "def test_x():",
      "    assert x",
    ]),
    line: 8,
    message: "malformed marker",
  },
  {
    name: "marker with an argument",
    file: "algorithms/a.py",
    text: make(HEADER, [
      "x = 1",
      "",
      "",
      "# @tests now",
      "def test_x():",
      "    assert x",
    ]),
    line: 11,
    message: "takes no argument",
  },
  {
    name: "@item without items header",
    file: "algorithms/a.py",
    text: make(HEADER, [
      "# @item one",
      "x = 1",
      "",
      "",
      "# @tests",
      "def test_x():",
      "    assert x",
    ]),
    line: 8,
    message: "need an 'items' header",
  },
  {
    name: "empty typed region",
    file: "algorithms/a.py",
    text: make(HEADER, [
      "# @type-start",
      "",
      "# @type-end",
      "x = 1",
      "",
      "",
      "# @tests",
      "def test_x():",
      "    assert x",
    ]),
    line: 10,
    message: "is empty",
  },
  {
    name: "problem without prompt or leetcode",
    file: "problems/a.py",
    text: make(withHeader({ 1: "# id: lc.a", 3: "# kind: problem" })),
    line: 1,
    message: "problems need",
  },
  // authored cloze blanks (P2-3)
  {
    name: "blank that does not occur",
    file: "algorithms/a.py",
    text: make(withHeader({}, ['# blanks: ["y = 2"]'])),
    line: 7,
    message: "does not occur",
  },
  {
    name: "blank that splits a word",
    file: "algorithms/a.py",
    text: make(withHeader({}, ['# blanks: ["x = "]']), [
      "xx = 1",
      "",
      "",
      "# @tests",
      "def test_x():",
      "    assert xx == 1",
    ]),
    line: 7,
    message: "does not occur",
  },
  {
    name: "unbalanced blank",
    file: "algorithms/a.py",
    text: make(withHeader({}, ['# blanks: ["f(x"]']), [
      "y = f(x)",
      "",
      "",
      "# @tests",
      "def test_x():",
      "    assert y",
    ]),
    line: 7,
    message: "balanced",
  },
  {
    name: "unbalanced @blank line",
    file: "algorithms/a.py",
    text: make(HEADER, [
      "y = max(  # @blank",
      "    1, 2",
      ")",
      "",
      "",
      "# @tests",
      "def test_x():",
      "    assert y == 2",
    ]),
    line: 8,
    message: "balanced",
  },
  {
    name: "@blank in the prefill",
    file: "algorithms/a.py",
    text: make(HEADER, [
      "# @prefill-start",
      "def f():  # @blank",
      "# @prefill-end",
      "# @type-start",
      "    return 1",
      "# @type-end",
      "",
      "",
      "# @tests",
      "def test_x():",
      "    assert f() == 1",
    ]),
    line: 1,
    message: "only marks typed lines",
  },
];
