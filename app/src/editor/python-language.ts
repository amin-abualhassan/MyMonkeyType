/**
 * The Python language configuration for Monaco, composed from VS Code's
 * rules (vscode-python-rules.ts) and switched by the editor behaviour
 * toggles. Pure (no Monaco import), so the rule matching is unit-tested;
 * monaco-setup.ts converts it to Monaco's types.
 */
import { DECREASE_INDENT_LINE } from "../engine/evaluate.ts";
import type { EditorBehavior } from "./behavior.ts";
import {
  VSCODE_PYTHON_EXTENSION_ON_ENTER_RULES as EXT,
  VSCODE_PYTHON_LANGUAGE_CONFIGURATION as BUILTIN,
} from "./vscode-python-rules.ts";

export type IndentKind = "none" | "indent" | "indentOutdent" | "outdent";

export type EnterRule = {
  name: string;
  beforeText: RegExp;
  afterText?: RegExp;
  action: { indent: IndentKind; appendText?: string };
};

export type PythonLanguageRules = {
  comments: { lineComment: string; blockComment: [string, string] };
  brackets: [string, string][];
  autoClosingPairs: { open: string; close: string; notIn?: string[] }[];
  surroundingPairs: { open: string; close: string }[];
  onEnterRules: EnterRule[];
  folding: { offSide: boolean; markers: { start: RegExp; end: RegExp } };
};

/**
 * Our addition (spec §6.1 "auto-dedent after return … raise"): outdent after
 * `return`/`raise` with a value, only with the cursor at the line end and the
 * line not ending in an open bracket, so `return foo(|)` still splits the
 * bracket pair (the problem vscode-python issue #10583 describes).
 */
export const OUTDENT_AFTER_RETURN: EnterRule = {
  name: "outdentAfterReturn",
  beforeText: /^\s+(?:return|raise)\b(?!.*[([{]\s*$).*$/,
  afterText: /^\s*$/,
  action: { indent: "outdent" },
};

function rule(
  name: string,
  r: { beforeText: string; afterText?: string; action: EnterRule["action"] },
): EnterRule {
  return {
    name,
    beforeText: new RegExp(r.beforeText),
    ...(r.afterText ? { afterText: new RegExp(r.afterText) } : {}),
    action: { ...r.action },
  };
}

export const DECREASE_INDENT = DECREASE_INDENT_LINE;

export function pythonLanguageRules(b: EditorBehavior): PythonLanguageRules {
  const onEnterRules: EnterRule[] = [];
  if (b.autoIndentOnEnter) {
    onEnterRules.push(rule("multiLineSeparator", EXT.multiLineSeparator));
    onEnterRules.push(rule("continueComment", EXT.continueComment));
    if (b.indentAfterColon) {
      onEnterRules.push(
        rule("indentAfterBlockStart", EXT.indentAfterBlockStart),
      );
    }
    if (b.autoDedentAfterExit) {
      onEnterRules.push(rule("outdentAfterBlockEnd", EXT.outdentAfterBlockEnd));
      onEnterRules.push(OUTDENT_AFTER_RETURN);
    }
  }
  return {
    comments: {
      lineComment: BUILTIN.comments.lineComment,
      blockComment: [...BUILTIN.comments.blockComment],
    },
    brackets: BUILTIN.brackets.map(([o, c]) => [o, c]),
    autoClosingPairs: BUILTIN.autoClosingPairs.map((p) =>
      "notIn" in p
        ? { open: p.open, close: p.close, notIn: [...p.notIn] }
        : { open: p.open, close: p.close },
    ),
    surroundingPairs: BUILTIN.surroundingPairs.map(([open, close]) => ({
      open,
      close,
    })),
    onEnterRules,
    folding: {
      offSide: BUILTIN.folding.offSide,
      markers: {
        start: new RegExp(BUILTIN.folding.markers.start),
        end: new RegExp(BUILTIN.folding.markers.end),
      },
    },
  };
}

/**
 * Monaco's autoIndent level for these toggles. Never "full": at that level
 * Monaco's indentation rules take over Enter and the outdent onEnter rules
 * (after pass/return/…) stop applying. Dedent on `else:` comes from an
 * on-type formatting provider instead, as in VS Code (Pylance).
 */
export function autoIndentLevel(
  b: EditorBehavior,
): "none" | "keep" | "advanced" {
  if (!b.autoIndentOnEnter) return "none";
  if (b.indentAfterColon || b.autoDedentAfterExit || b.autoDedentKeywords) {
    return "advanced";
  }
  return "keep";
}

/** Block headers an `else`/`elif`/`except`/`finally` line can attach to. */
const ATTACHES_TO: Record<string, RegExp> = {
  else: /^(?:if|elif|for|async\s+for|while|try|except)\b/,
  elif: /^(?:if|elif)\b/,
  except: /^(?:try|except)\b/,
  finally: /^(?:try|except|else)\b/,
};

/**
 * On-type dedent (typing the ':' of `else:` and friends): the indentation the
 * line should move to, or null to leave it. Scans up for the block header
 * the keyword attaches to: a matching header at the line's own indentation
 * means it is already right; the nearest shallower matching header wins.
 */
export function dedentOnTypeIndent(
  lines: readonly string[],
  index: number,
): number | null {
  const line = lines[index] ?? "";
  if (!DECREASE_INDENT.test(line)) return null;
  const keyword = /^\s*(elif|else|except|finally)\b/.exec(line)?.[1];
  const attaches = keyword ? ATTACHES_TO[keyword] : undefined;
  if (!attaches) return null;
  const cur = line.length - line.trimStart().length;
  for (let i = index - 1; i >= 0; i--) {
    const l = lines[i]!;
    if (l.trim() === "") continue;
    const ind = l.length - l.trimStart().length;
    if (ind > cur) continue;
    const isHeader = attaches.test(l.trim());
    if (ind === cur) {
      if (isHeader) return null;
      continue;
    }
    return isHeader ? ind : null;
  }
  return null;
}

/** First onEnterRule that applies, as Monaco evaluates them (in order). */
export function matchEnterRule(
  rules: readonly EnterRule[],
  beforeText: string,
  afterText: string,
): EnterRule | undefined {
  return rules.find(
    (r) =>
      r.beforeText.test(beforeText) &&
      (r.afterText === undefined || r.afterText.test(afterText)),
  );
}
