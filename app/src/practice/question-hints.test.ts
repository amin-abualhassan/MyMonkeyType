import { describe, expect, it } from "vitest";
import {
  answerTypeHint,
  codeTokens,
  literalKind,
  nextToken,
  optionToRemove,
  placeOneLine,
} from "./question-hints.ts";

describe("question hints (S2.4)", () => {
  it("tokens ignore whitespace and keep operators whole", () => {
    expect(codeTokens("x  //= 2 ** y")).toEqual(["x", "//=", "2", "**", "y"]);
    expect(codeTokens('s = "a b"')).toEqual(["s", "=", '"a b"']);
  });

  it("the next token of the standard answer after yours", () => {
    const std = "for x in (5, 1, 8):\n    heapq.heappush(h, -x)";
    expect(nextToken("", std)).toBe("for");
    expect(nextToken("for x in (5,", std)).toBe("1");
    expect(nextToken("for   x in", std)).toBe("(");
    // halfway through a word: the whole word
    expect(nextToken("for x in (5, 1, 8):\n    heapq.hea", std)).toBe(
      "heappush",
    );
    expect(nextToken(std, std)).toBeNull();
    // gone another way: the standard's token where yours left it
    expect(nextToken("while", std)).toBe("for");
  });

  it("the type of a Python literal in words", () => {
    expect(literalKind("-8")).toBe("an int");
    expect(literalKind("3.5")).toBe("a float");
    expect(literalKind("'abc'")).toBe("a str");
    expect(literalKind("[1, 2]")).toBe("a list");
    expect(literalKind("(1, 2)")).toBe("a tuple");
    expect(literalKind("(1,)")).toBe("a tuple");
    expect(literalKind("{'a': 1}")).toBe("a dict");
    expect(literalKind("{1, 2}")).toBe("a set");
    expect(literalKind("{}")).toBe("a dict");
    expect(literalKind("set()")).toBe("a set");
    expect(literalKind("True")).toBe("a bool (True or False)");
    expect(literalKind("None")).toBe("None");
    expect(answerTypeHint("0\n1\n", "stdout")).toBe("It prints 2 lines.");
    expect(answerTypeHint("KeyError", "exception")).toBe(
      "It raises an exception: name it.",
    );
  });

  it("removes wrong options one at a time, in the order shown, keeping one", () => {
    const opts = [
      { correct: true },
      { correct: false },
      { correct: false },
      { correct: false },
    ];
    expect(optionToRemove(opts, [2, 0, 3, 1], new Set())).toBe(2);
    expect(optionToRemove(opts, [2, 0, 3, 1], new Set([2]))).toBe(3);
    expect(optionToRemove(opts, [2, 0, 3, 1], new Set([2, 3]))).toBeNull();
  });

  it("parsons: puts the first misplaced line where it belongs", () => {
    const std = [
      { i: 0, indent: 0 },
      { i: 1, indent: 1 },
      { i: 2, indent: 0 },
    ];
    expect(
      placeOneLine(
        [
          { i: 2, indent: 0 },
          { i: 0, indent: 0 },
        ],
        std,
      ),
    ).toEqual([
      { i: 0, indent: 0 },
      { i: 2, indent: 0 },
    ]);
    expect(
      placeOneLine(
        [
          { i: 0, indent: 0 },
          { i: 1, indent: 0 },
          { i: 2, indent: 0 },
        ],
        std,
      ),
    ).toEqual([
      { i: 0, indent: 0 },
      { i: 1, indent: 1 },
      { i: 2, indent: 0 },
    ]);
    expect(placeOneLine(std, std)).toBeNull();
  });
});
