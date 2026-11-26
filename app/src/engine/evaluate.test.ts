import { describe, expect, it } from "vitest";
import {
  DEFAULT_PROFILE,
  evaluate,
  type Cursor,
  type EngineProfile,
} from "./evaluate.ts";
import { normalize } from "./text.ts";

/** Doc with a `|` marking the cursor. */
function at(docWithCursor: string): { doc: string; cursor: Cursor } {
  const i = docWithCursor.indexOf("|");
  if (i < 0) throw new Error("no | in doc");
  const doc = docWithCursor.slice(0, i) + docWithCursor.slice(i + 1);
  const before = doc.slice(0, i).split("\n");
  return {
    doc,
    cursor: { line: before.length - 1, col: before.at(-1)!.length },
  };
}

function status(
  docWithCursor: string,
  target: string,
  profile?: EngineProfile,
) {
  const { doc, cursor } = at(docWithCursor);
  return evaluate(doc, cursor, target, profile);
}

const noDedent: EngineProfile = { ...DEFAULT_PROFILE, autoDedent: false };

describe("evaluate: basics", () => {
  const T = "x = 1\ny = 2";
  it("empty doc is on track", () => {
    expect(status("|", T).status).toBe("on-track");
    expect(status("|", T).progressIndex).toBe(0);
  });
  it("a correct prefix is on track, progress follows the cursor", () => {
    const r = status("x = 1\ny|", T);
    expect(r.status).toBe("on-track");
    expect(r.progressIndex).toBe(7);
  });
  it("the full text is complete", () => {
    expect(status("x = 1\ny = 2|", T).status).toBe("complete");
  });
  it("trailing whitespace and blank lines don't block completion", () => {
    expect(status("x = 1  \ny = 2\n    |", T).status).toBe("complete");
  });
  it("a wrong character is off track", () => {
    const r = status("x = 2|", T);
    expect(r.status).toBe("off-track");
    expect(r.progressIndex).toBe(4);
    expect(r.errors).toEqual([{ line: 0, startCol: 4, endCol: 5 }]);
  });
  it("a completed line that differs is off track", () => {
    expect(status("x = 2\n|", T).status).toBe("off-track");
  });
  it("Enter before the line is complete is off track", () => {
    expect(status("x = \n|", T).status).toBe("off-track");
  });
  it("typing past the end is off track", () => {
    expect(status("x = 1\ny = 2\nz|", T).status).toBe("off-track");
  });
  it("CRLF in the document is tolerated", () => {
    expect(evaluate("x = 1\r\ny", { line: 1, col: 1 }, T).status).toBe(
      "on-track",
    );
  });
});

describe("evaluate: indentation", () => {
  const T = "def f():\n    if x:\n        return 1\n    return 2";
  it("any amount of indentation on a whitespace-only line is pending", () => {
    expect(status("def f():\n|", T).status).toBe("on-track");
    expect(status("def f():\n        |", T).status).toBe("on-track");
    expect(status("def f():\n  |", T).status).toBe("on-track");
  });
  it("progress inside pending indentation stops at the target indent", () => {
    expect(status("def f():\n        |", T).progressIndex).toBe(9 + 4);
  });
  it("content at the wrong indentation is off track", () => {
    expect(status("def f():\n        i|", T).status).toBe("off-track");
    expect(status("def f():\ni|", T).status).toBe("off-track");
  });
  it("after return (auto-dedent on Enter) the new line is pending", () => {
    expect(
      status("def f():\n    if x:\n        return 1\n    |", T).status,
    ).toBe("on-track");
  });
  it("whitespace-only lines left behind still count as blank", () => {
    const T2 = "def f():\n    pass\n\n\ndef g():\n    pass";
    expect(status("def f():\n    pass\n    \n\nd|", T2).status).toBe(
      "on-track",
    );
  });
});

describe("evaluate: auto-dedent on else/elif/except/finally", () => {
  const T = "if x:\n    a = 1\nelse:\n    b = 2";
  it("typing else one level too deep is pending while the editor dedents", () => {
    expect(status("if x:\n    a = 1\n    els|", T).status).toBe("on-track");
    expect(status("if x:\n    a = 1\n    else:|", T).status).toBe("on-track");
    expect(status("if x:\n    a = 1\nelse:|", T).status).toBe("on-track");
  });
  it("…but not without auto-dedent, and not two levels too deep", () => {
    expect(status("if x:\n    a = 1\n    e|", T, noDedent).status).toBe(
      "off-track",
    );
    expect(status("if x:\n    a = 1\n        e|", T).status).toBe("off-track");
  });
  it("Enter on the still-indented else line is off track", () => {
    expect(status("if x:\n    a = 1\n    else:\n|", T).status).toBe(
      "off-track",
    );
  });
  it.each([
    ["elif y > 0:", "elif y"],
    ["except ValueError as e:", "except Val"],
    ["finally:", "final"],
  ])("works for %s", (line, typed) => {
    const T2 = `try:\n    a = 1\n${line}\n    b = 2`;
    expect(status(`try:\n    a = 1\n    ${typed}|`, T2).status).toBe(
      "on-track",
    );
  });
  it("other lines get no leniency", () => {
    const T2 = "if x:\n    a = 1\nb = 2";
    expect(status("if x:\n    a = 1\n    b|", T2).status).toBe("off-track");
  });
});

describe("evaluate: auto-closed brackets and quotes", () => {
  it("an auto-closed bracket after the cursor is pending", () => {
    const r = status("foo(|)", "foo(a, b)");
    expect(r.status).toBe("on-track");
    expect(r.pendingAutoClose).toBe(")");
  });
  it("nested pending closers in order", () => {
    expect(status("f([1|])", "f([1, 2], 3)").pendingAutoClose).toBe("])");
    expect(status("f([1|)]", "f([1, 2], 3)").status).toBe("off-track");
  });
  it("an auto-closed final closer must be typed over before completion", () => {
    const r = status("foo(a, b|)", "foo(a, b)");
    expect(r.status).toBe("on-track");
    expect(r.pendingAutoClose).toBe(")");
    expect(status("x = [\n    1,\n|]", "x = [\n    1,\n]").status).toBe(
      "on-track",
    );
  });
  it("typing over the closer completes", () => {
    expect(status("foo(a, b)|", "foo(a, b)").status).toBe("complete");
  });
  it("Backspace on an empty pair (both deleted) is on track", () => {
    expect(status("foo|", "foo(a)").status).toBe("on-track");
  });
  it("Enter between brackets: closer moves below the cursor", () => {
    const T = "x = foo(\n    a,\n    b,\n)";
    expect(status("x = foo(|)", T).status).toBe("on-track");
    expect(status("x = foo(\n    |\n)", T).status).toBe("on-track");
    expect(status("x = foo(\n    a,\n    |\n)", T).status).toBe("on-track");
    expect(status("x = foo(\n    a,\n    b,\n)|", T).status).toBe("complete");
  });
  it.each([
    ["[", "]"],
    ["{", "}"],
  ])("Enter between %s%s", (open, close) => {
    const T = `x = ${open}\n    1,\n${close}`;
    expect(status(`x = ${open}\n    |\n${close}`, T).status).toBe("on-track");
  });
  it("a closer the target doesn't need is off track", () => {
    expect(status("foo(|)]", "foo(a)").status).toBe("off-track");
  });
  it("non-closer text after the cursor is off track", () => {
    expect(status("foo(|x)", "foo(a)").status).toBe("off-track");
  });
  it("auto-closed quotes", () => {
    expect(status('print("|")', 'print("hi")').pendingAutoClose).toBe('")');
    expect(status('print(f"|")', 'print(f"{x}")').status).toBe("on-track");
  });
  it("quotes inside strings", () => {
    const T = `s = "it's"`;
    expect(status(`s = "it'|"`, T).status).toBe("on-track");
    expect(status(`s = "it's"|`, T).status).toBe("complete");
  });
});

describe("evaluate: cursor movement and editing", () => {
  const T = "x = foo(a)\ny = 2";
  it("Home on a finished document is on track (rest matches)", () => {
    expect(status("x = foo(a)\n|y = 2", T).status).toBe("complete");
    expect(status("|x = foo(a)\ny", T).status).toBe("on-track");
  });
  it("cursor moved back inside text that is complete after it", () => {
    expect(status("x = fo|o(a)\ny", T).status).toBe("on-track");
  });
  it("Home on a partial line: the correct text after the cursor is fine", () => {
    expect(status("|x = fo", T).status).toBe("on-track");
  });
  it("wrong text after the cursor is off track", () => {
    expect(status("|x = fx", T).status).toBe("off-track");
  });
  it("fixing a missing character in the middle is on track", () => {
    expect(status("x = foo|(a)\ny", T).status).toBe("on-track");
  });
  it("deleting inside finished text is off track", () => {
    expect(status("x = f|o(a)\ny", T).status).toBe("off-track");
  });
  it("Ctrl+Backspace leaves a shorter prefix", () => {
    expect(status("x = |", T).status).toBe("on-track");
  });
  it("Ctrl+Delete removing a pending closer is on track", () => {
    expect(status("x = foo(|", T).status).toBe("on-track");
  });
  it("undo back to an earlier prefix is on track", () => {
    expect(status("x = foo(a)\n|", T).status).toBe("on-track");
  });
});

describe("evaluate: errors for free mode", () => {
  const T = "a = 1\nb = 2\nc = 3";
  it("marks the wrong part of completed lines and the cursor line", () => {
    const r = status("a = 9\nb = 2\nc = x|", T);
    expect(r.status).toBe("off-track");
    expect(r.errors).toEqual([
      { line: 0, startCol: 4, endCol: 5 },
      { line: 2, startCol: 4, endCol: 5 },
    ]);
  });
  it("marks a line that ended too early", () => {
    expect(status("a = \nb|", T).errors).toEqual([
      { line: 0, startCol: 2, endCol: 3 },
    ]);
  });
  it("marks extra lines", () => {
    expect(status("a = 1\nb = 2\nc = 3\nd|", T).errors).toEqual([
      { line: 3, startCol: 0, endCol: 1 },
    ]);
  });
  it("completion after fixing every error", () => {
    expect(status("a = 1\nb = 2\nc = 3|", T).errors).toEqual([]);
  });
});

describe("normalize", () => {
  it("LF, tabs, trailing whitespace, trailing blank lines", () => {
    expect(normalize("a\r\n\tb  \n\n  \n")).toBe("a\n    b");
  });
});
