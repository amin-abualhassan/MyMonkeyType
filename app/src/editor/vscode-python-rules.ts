/**
 * Python editing rules taken from VS Code, so Monaco auto-indents, dedents
 * and auto-closes exactly like VS Code does.
 *
 * Sources (both MIT licensed, Copyright (c) Microsoft Corporation):
 * 1. Built-in language configuration:
 *    microsoft/vscode extensions/python/language-configuration.json
 *    commit 2d5f7fd0726c0c452e3d2466fb5480b636d1ad92 (file unchanged on main, 2026-11-26)
 * 2. Rules the Python extension adds at runtime:
 *    microsoft/vscode-python src/client/language/languageConfiguration.ts
 *    commit 971d8bf4aa8230cef273b20987a0fcd85e602c39
 *    (`verboseRegExp` patterns written out without their layout whitespace)
 *
 * MIT License: Permission is hereby granted, free of charge, to any person
 * obtaining a copy of this software and associated documentation files (the
 * "Software"), to deal in the Software without restriction, including without
 * limitation the rights to use, copy, modify, merge, publish, distribute,
 * sublicense, and/or sell copies of the Software, and to permit persons to
 * whom the Software is furnished to do so, subject to the following
 * conditions: The above copyright notice and this permission notice shall be
 * included in all copies or substantial portions of the Software. THE
 * SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
 *
 * Neither source defines `indentationRules` or `wordPattern`; the dedent
 * rules for `return` and `else`/`elif`/`except`/`finally` that VS Code users
 * get from Pylance's on-type formatting are added in python-language.ts.
 */

/** 1. extensions/python/language-configuration.json, verbatim. */
export const VSCODE_PYTHON_LANGUAGE_CONFIGURATION = {
  comments: {
    lineComment: "#",
    blockComment: ['"""', '"""'],
  },
  brackets: [
    ["{", "}"],
    ["[", "]"],
    ["(", ")"],
  ],
  autoClosingPairs: [
    { open: "{", close: "}" },
    { open: "[", close: "]" },
    { open: "(", close: ")" },
    { open: '"', close: '"', notIn: ["string"] },
    { open: 'r"', close: '"', notIn: ["string", "comment"] },
    { open: 'R"', close: '"', notIn: ["string", "comment"] },
    { open: 'u"', close: '"', notIn: ["string", "comment"] },
    { open: 'U"', close: '"', notIn: ["string", "comment"] },
    { open: 'f"', close: '"', notIn: ["string", "comment"] },
    { open: 'F"', close: '"', notIn: ["string", "comment"] },
    { open: 'b"', close: '"', notIn: ["string", "comment"] },
    { open: 'B"', close: '"', notIn: ["string", "comment"] },
    { open: "'", close: "'", notIn: ["string", "comment"] },
    { open: "r'", close: "'", notIn: ["string", "comment"] },
    { open: "R'", close: "'", notIn: ["string", "comment"] },
    { open: "u'", close: "'", notIn: ["string", "comment"] },
    { open: "U'", close: "'", notIn: ["string", "comment"] },
    { open: "f'", close: "'", notIn: ["string", "comment"] },
    { open: "F'", close: "'", notIn: ["string", "comment"] },
    { open: "b'", close: "'", notIn: ["string", "comment"] },
    { open: "B'", close: "'", notIn: ["string", "comment"] },
    { open: "`", close: "`", notIn: ["string"] },
  ],
  surroundingPairs: [
    ["{", "}"],
    ["[", "]"],
    ["(", ")"],
    ['"', '"'],
    ["'", "'"],
    ["`", "`"],
  ],
  folding: {
    offSide: true,
    markers: {
      start: "^\\s*#\\s*region\\b",
      end: "^\\s*#\\s*endregion\\b",
    },
  },
  onEnterRules: [
    {
      beforeText:
        "^\\s*(?:def|class|for|if|elif|else|while|try|with|finally|except|async).*?:\\s*$",
      action: { indent: "indent" },
    },
  ],
} as const;

/** 2. onEnterRules of the VS Code Python extension (in order). */
export const VSCODE_PYTHON_EXTENSION_ON_ENTER_RULES = {
  /** a line ending in a backslash continues on the next line, indented */
  multiLineSeparator: {
    beforeText: "^(?!\\s+\\\\)[^#\\n]+\\\\$",
    action: { indent: "indent" },
  },
  /** Enter in the middle of a comment continues the comment */
  continueComment: {
    beforeText: "^\\s*#.*",
    afterText: ".+$",
    action: { indent: "none", appendText: "# " },
  },
  /** block-beginning statements indent the next line */
  indentAfterBlockStart: {
    beforeText:
      "^\\s*(?:(?:(?:class|def|async\\s+def|except|for|async\\s+for|if|elif|while|with|async\\s+with|match|case)\\b.*)|else|try|finally)\\s*[:]\\s*(?:[#].*)?$",
    action: { indent: "indent" },
  },
  /** block-ending statements outdent the next line */
  outdentAfterBlockEnd: {
    beforeText:
      "^(?:(?:\\s*(?:pass))|(?:\\s+(?:raise|break|continue)))\\s*(?:[#].*)?$",
    action: { indent: "outdent" },
  },
} as const;
