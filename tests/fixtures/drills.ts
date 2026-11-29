/**
 * Drill files (Phase 2.5, docs/CONTENT_FORMAT.md "Drills"), shared by the
 * parser unit tests, the TS/Python cross-check and the validator tests.
 */

/** One item: its header entry (YAML block lines) and its code block. */
export type DrillItem = { header: string[]; code: string[] };

export function drillFile(
  id: string,
  items: DrillItem[],
  opts: { preamble?: string[]; tests?: string[]; extraHeader?: string[] } = {},
): string {
  return [
    "# ---",
    `# id: ${id}`,
    "# title: Sample drills",
    "# kind: drill",
    "# topics: [string]",
    "# difficulty: easy",
    ...(opts.extraHeader ?? []),
    "# items:",
    ...items.flatMap((it) => it.header.map((l) => `#   ${l}`)),
    "# ---",
    ...(opts.preamble ?? []),
    ...items.flatMap((it) => [...it.code, ""]),
    "# @tests",
    ...(opts.tests ?? []),
    "",
  ].join("\n");
}

export const REVERSE: DrillItem = {
  header: [
    "- id: reverse",
    "  title: Reverse a string",
    "  drill_type: write",
    "  prompt: Reverse `s`.",
    `  expect: "'dlroW ,olleH'"`,
    "  tags: [seed]",
  ],
  code: [
    "# @item reverse",
    "# @setup",
    's = "Hello, World"',
    "# @answer",
    "s[::-1]",
    "# @alt",
    '"".join(reversed(s))',
  ],
};

export const PREDICT: DrillItem = {
  header: [
    "- id: floor",
    "  title: Floor division",
    "  drill_type: predict",
    "  prompt: |-",
    "    What does this evaluate to?",
    "    ```python",
    "    -7 // 2",
    "    ```",
    '  expect: "-4"',
  ],
  code: ["# @item floor", "-4"],
};

export const PRINTS: DrillItem = {
  header: [
    "- id: countdown",
    "  title: Count down",
    "  drill_type: write",
    "  prompt: Print 2, 1, 0 on separate lines with `range`.",
    '  expect_stdout: "2\\n1\\n0\\n"',
  ],
  code: ["# @item countdown", "for i in range(2, -1, -1):", "    print(i)"],
};

export const FIX: DrillItem = {
  header: [
    "- id: grid",
    "  title: Separate rows",
    "  drill_type: fix",
    "  prompt: |-",
    "    Make the rows separate lists.",
    "    ```python",
    "    grid = [[0] * 2] * 2",
    "    ```",
    "  check: grid[0] is not grid[1] and grid == [[0, 0], [0, 0]]",
  ],
  code: ["# @item grid", "grid = [[0] * 2 for _ in range(2)]"],
};

export const TRANSLATE: DrillItem = {
  header: [
    "- id: squares",
    "  title: Loop to comprehension",
    "  drill_type: translate",
    "  prompt: |-",
    "    As one comprehension:",
    "    ```python",
    "    res = []",
    "    for x in nums:",
    "        res.append(x * x)",
    "    ```",
    "  check: res == [1, 4, 9]",
  ],
  code: [
    "# @item squares",
    "# @setup",
    "nums = [1, 2, 3]",
    "# @answer",
    "res = [x * x for x in nums]",
  ],
};

/** A valid drill file using every per-item field and marker. */
export const DRILL_FILES: Record<string, string> = {
  "drills/sample_drills.py": drillFile(
    "drill.sample",
    [REVERSE, PREDICT, PRINTS, FIX, TRANSLATE],
    { preamble: ["import copy", ""] },
  ),
};

/** 1-based line of the n-th line equal to `needle` (trimmed). */
function lineOf(text: string, needle: string, n = 1): number {
  let seen = 0;
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (lines[i]!.trim() === needle && ++seen === n) return i + 1;
  }
  throw new Error(`no line '${needle}'`);
}

const plain = (
  over: Partial<DrillItem> & { drop?: string } = {},
): DrillItem => ({
  header: (over.header ?? REVERSE.header).filter(
    (l) => !over.drop || !l.trimStart().startsWith(over.drop),
  ),
  code: over.code ?? REVERSE.code,
});

type Bad = {
  name: string;
  file: string;
  text: string;
  line: number;
  message: string;
};

function bad(
  name: string,
  text: string,
  line: number | string,
  message: string,
  file = "drills/a.py",
): Bad {
  return {
    name,
    file,
    text,
    line: typeof line === "number" ? line : lineOf(text, line),
    message,
  };
}

const ITEMS_LINE = 7;
const noType = drillFile("drill.a", [plain({ drop: "drill_type" })]);
const noCheck = drillFile("drill.a", [plain({ drop: "expect" })]);
const noPrompt = drillFile("drill.a", [plain({ drop: "prompt" })]);
const setupNoAnswer = drillFile("drill.a", [
  plain({ code: ["# @item reverse", "# @setup", 's = "x"', "s[::-1]"] }),
]);
const altRepeat = drillFile("drill.a", [
  plain({ code: ["# @item reverse", "s[::-1]", "# @alt", "s[::-1]"] }),
]);
const altPrefix = drillFile("drill.a", [
  plain({ code: ["# @item reverse", "s[::-1]", "# @alt", "s[::"] }),
]);
// with either quote style on, 's + 'a'' completes before 's + "a" + s'
const altPrefixQuotes = drillFile("drill.a", [
  plain({ code: ["# @item reverse", 's + "a" + s', "# @alt", "s + 'a'"] }),
]);
const tooManyAlts = drillFile("drill.a", [
  plain({
    code: [
      "# @item reverse",
      "s[::-1]",
      ...["a", "b", "c", "d", "e"].flatMap((x) => ["# @alt", x]),
    ],
  }),
]);
const codeBeforeAnswer = drillFile("drill.a", [
  plain({ code: ["# @item reverse", 's = "x"', "# @answer", "s[::-1]"] }),
]);
const resolveItem = drillFile("drill.a", [
  plain({
    header: REVERSE.header.map((l) =>
      l.replace("drill_type: write", "drill_type: resolve"),
    ),
  }),
]);
const emptyAlt = drillFile("drill.a", [
  plain({ code: ["# @item reverse", "s[::-1]", "# @alt", "", "# @alt", "x"] }),
]);
const setupNotFirst = drillFile("drill.a", [
  plain({
    code: [
      "# @item reverse",
      "s = 1",
      "# @setup",
      "t = 2",
      "# @answer",
      "s[::-1]",
    ],
  }),
]);

const NOT_DRILL_HEADER = [
  "# ---",
  "# id: py.x",
  "# title: X",
  "# kind: idiom",
  "# topics: [string]",
  "# difficulty: easy",
];
const setupInIdiom = [
  ...NOT_DRILL_HEADER,
  "# items:",
  "#   - {id: a, title: A}",
  "# ---",
  "# @item a",
  "# @setup",
  "s = 1",
  "# @answer",
  "s",
  "",
  "# @tests",
  "",
].join("\n");
const drillFieldsOnIdiom = [
  ...NOT_DRILL_HEADER,
  "# items:",
  '#   - {id: a, title: A, expect: "1"}',
  "# ---",
  "# @item a",
  "s = 1",
  "",
  "# @tests",
  "",
].join("\n");
const writeOnAlgorithm = [
  "# ---",
  "# id: algo.x",
  "# title: X",
  "# kind: algorithm",
  "# topics: [graph]",
  "# difficulty: easy",
  "# drill_type: write",
  "# ---",
  "x = 1",
  "",
  "# @tests",
  "",
].join("\n");
const resolveNoRecall = [
  "# ---",
  "# id: lc.x.resolve",
  "# title: X",
  "# kind: problem",
  "# topics: [array]",
  "# difficulty: easy",
  "# leetcode: {id: 1, slug: two-sum}",
  "# prompt: Re-solve it.",
  "# variant_of: lc.two-sum",
  "# drill_type: resolve",
  "# ---",
  "# @prefill-start",
  "def f():",
  "    # @prefill-end",
  "    # @type-start",
  "    return 1",
  "    # @type-end",
  "",
  "# @tests",
  "",
].join("\n");

/** Malformed drill files: the line both parsers must report. */
export const MALFORMED_DRILLS: Bad[] = [
  bad(
    "drill item without a drill_type",
    noType,
    ITEMS_LINE,
    "needs a drill_type",
  ),
  bad(
    "drill item without expect, expect_stdout or check",
    noCheck,
    ITEMS_LINE,
    "needs expect",
  ),
  bad("drill item without a prompt", noPrompt, ITEMS_LINE, "needs a prompt"),
  bad(
    "@setup without @answer",
    setupNoAnswer,
    "# @setup",
    "needs an '# @answer'",
  ),
  bad(
    "@alt repeating the answer",
    altRepeat,
    "# @alt",
    "repeats another answer",
  ),
  bad(
    "@alt that is a prefix of the answer",
    altPrefix,
    "# @alt",
    "prefixes of each other",
  ),
  bad(
    "@alt that is a prefix of the answer in the other quote style",
    altPrefixQuotes,
    "# @alt",
    "prefixes of each other",
  ),
  bad(
    "five alternatives",
    tooManyAlts,
    lineOf(tooManyAlts, "# @alt", 5),
    "at most 4",
  ),
  bad(
    "code before @answer without @setup",
    codeBeforeAnswer,
    "# @answer",
    "needs a '# @setup'",
  ),
  bad(
    "resolve on a drill item",
    resolveItem,
    ITEMS_LINE,
    "is for problem variants",
  ),
  bad("an empty alternative", emptyAlt, "# @alt", "is empty"),
  bad("@setup after code", setupNotFirst, "# @setup", "must directly follow"),
  bad(
    "@setup in an idiom file",
    setupInIdiom,
    "# @setup",
    "only for items of drill files",
    "python/a.py",
  ),
  bad(
    "drill fields on an idiom item",
    drillFieldsOnIdiom,
    7,
    "only for kind: drill",
    "python/a.py",
  ),
  bad(
    "drill_type on an algorithm",
    writeOnAlgorithm,
    7,
    "can only be 'resolve'",
    "algorithms/a.py",
  ),
  bad(
    "resolve without recall: true",
    resolveNoRecall,
    10,
    "needs recall: true",
    "problems/a.py",
  ),
];
