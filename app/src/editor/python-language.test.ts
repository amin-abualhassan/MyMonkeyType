import { describe, expect, it } from "vitest";
import { builtinEditorPreset } from "./behavior.ts";
import {
  autoIndentLevel,
  DECREASE_INDENT,
  dedentOnTypeIndent,
  matchEnterRule,
  pythonLanguageRules,
} from "./python-language.ts";
import { VSCODE_PYTHON_LANGUAGE_CONFIGURATION } from "./vscode-python-rules.ts";

const leetcode = builtinEditorPreset("leetcode").behavior;
const plain = builtinEditorPreset("plain").behavior;
const rules = pythonLanguageRules(leetcode).onEnterRules;
const hit = (before: string, after = "") =>
  matchEnterRule(rules, before, after);

describe("onEnterRules (VS Code + Python extension + our return rule)", () => {
  it.each([
    "def f(a, b):",
    "    async def f():",
    "class A(B):",
    "for x in xs:",
    "    async for x in xs:",
    "if a and b:",
    "elif x:",
    "else:",
    "while True:",
    "try:",
    "except ValueError as e:",
    "finally:",
    "with open(p) as f:",
    "match cmd:",
    "    case 1:",
    "if x:  # comment",
  ])("indents after %s", (line) => {
    expect(hit(line)?.name).toBe("indentAfterBlockStart");
    expect(hit(line)?.action.indent).toBe("indent");
  });

  it.each(["x = 1", "lambda x: x", "d = {1: 2}", "    res.append(x)"])(
    "does nothing after %s",
    (line) => {
      expect(hit(line)).toBeUndefined();
    },
  );

  it.each([
    "    pass",
    "pass",
    "    break",
    "    continue",
    "    raise",
    "        break  # done",
  ])("outdents after %s (Python extension rule)", (line) => {
    expect(hit(line)?.name).toBe("outdentAfterBlockEnd");
  });

  it.each([
    "    return",
    "    return x",
    "        return [a, b]",
    "    raise ValueError(x)",
  ])("outdents after %s at the line end (our rule)", (line) => {
    expect(hit(line)?.name).toBe("outdentAfterReturn");
  });

  it("does not outdent inside a bracket pair after return", () => {
    expect(hit("    return foo(", ")")).toBeUndefined();
    expect(hit("    return [", "")).toBeUndefined();
    expect(hit("    raise ValueError(", ")")).toBeUndefined();
  });

  it("continues comments when Enter splits one", () => {
    expect(hit("# some", " text")?.action).toEqual({
      indent: "none",
      appendText: "# ",
    });
    expect(hit("# all of it", "")).toBeUndefined();
  });

  it("indents after a line continuation backslash", () => {
    expect(hit("x = a + \\")?.name).toBe("multiLineSeparator");
  });
});

describe("indentation rules", () => {
  it.each([
    "else:",
    "    elif x > 0:",
    "except KeyError:",
    "finally:",
    "    except (A, B) as e:  # x",
  ])("decrease indent on %s", (line) => {
    expect(DECREASE_INDENT.test(line)).toBe(true);
  });
  it.each(["elsewhere = 1", "else_ = 2", "finally_done()", "x = else_branch"])(
    "not on %s",
    (line) => {
      expect(DECREASE_INDENT.test(line)).toBe(false);
    },
  );
});

describe("dedent on type (else/elif/except/finally)", () => {
  const at = (src: string) => {
    const lines = src.split("\n");
    return dedentOnTypeIndent(lines, lines.length - 1);
  };
  it("moves a line typed one level too deep to its header", () => {
    expect(at("if x:\n    a = 1\n    else:")).toBe(0);
    expect(at("def f():\n    if x:\n        a = 1\n        elif y:")).toBe(4);
    expect(at("try:\n    a()\n    except ValueError:")).toBe(0);
    expect(at("try:\n    a()\nexcept E:\n    b()\n    finally:")).toBe(0);
    expect(at("for x in y:\n    a()\n    else:")).toBe(0);
  });
  it("leaves a line already at its header's indentation", () => {
    expect(at("if a:\n    if b:\n        x\n    else:")).toBeNull();
    expect(at("if x:\n    a = 1\nelse:")).toBeNull();
  });
  it("needs a matching header", () => {
    expect(at("x = 1\n    else:")).toBeNull();
    expect(at("while x:\n    a\n    elif y:")).toBeNull();
    expect(at("if x:\n    a = 1\n    elsewhere = 2")).toBeNull();
  });
});

describe("toggles", () => {
  it("LeetCode uses all rules at Monaco's advanced auto-indent level", () => {
    const r = pythonLanguageRules(leetcode);
    expect(r.onEnterRules.map((x) => x.name)).toEqual([
      "multiLineSeparator",
      "continueComment",
      "indentAfterBlockStart",
      "outdentAfterBlockEnd",
      "outdentAfterReturn",
    ]);
    expect(autoIndentLevel(leetcode)).toBe("advanced");
  });
  it("Plain has no auto-indent", () => {
    expect(pythonLanguageRules(plain).onEnterRules).toEqual([]);
    expect(autoIndentLevel(plain)).toBe("none");
  });
  it("each indentation toggle removes its rules", () => {
    const noColon = pythonLanguageRules({
      ...leetcode,
      indentAfterColon: false,
    });
    expect(
      noColon.onEnterRules.some((r) => r.name === "indentAfterBlockStart"),
    ).toBe(false);
    const noExit = pythonLanguageRules({
      ...leetcode,
      autoDedentAfterExit: false,
    });
    expect(noExit.onEnterRules.some((r) => r.name.startsWith("outdent"))).toBe(
      false,
    );
    const noKeywords = { ...leetcode, autoDedentKeywords: false };
    expect(autoIndentLevel(noKeywords)).toBe("advanced");
  });
  it("keeps VS Code's auto-closing pairs and brackets", () => {
    const r = pythonLanguageRules(leetcode);
    expect(r.autoClosingPairs).toHaveLength(
      VSCODE_PYTHON_LANGUAGE_CONFIGURATION.autoClosingPairs.length,
    );
    expect(r.autoClosingPairs).toContainEqual({
      open: 'f"',
      close: '"',
      notIn: ["string", "comment"],
    });
    expect(r.brackets).toEqual([
      ["{", "}"],
      ["[", "]"],
      ["(", ")"],
    ]);
  });
});
