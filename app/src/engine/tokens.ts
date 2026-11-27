/**
 * Token classification (docs/PLAN_PHASE2.md P2-1.2). Pure: a small Python
 * lexer plus a structural pass over lines and brackets (no parser). Used by
 * cloze blank strategies, the fade styles and symbol drills.
 *
 * The Monaco token type of each token comes from the editor layer
 * (`monaco.editor.tokenize`, passed in as `monacoTypes`), so it matches the
 * syntax colours; without it a close equivalent is filled in.
 */

export type SemanticClass =
  | "keyword"
  | "builtin-call"
  | "stdlib-call"
  | "method-call"
  | "identifier"
  | "parameter"
  | "number"
  | "string"
  | "operator"
  | "comparison"
  | "bracket"
  | "punctuation"
  | "comment";

/** Higher-level classes: spans over several tokens. */
export type StructuralClass =
  "lambda-body" | "key-argument" | "condition" | "return-expr";

export type Token = {
  /** offsets into the text, [start, end) */
  start: number;
  end: number;
  text: string;
  /** 0-based line */
  line: number;
  cls: SemanticClass;
  /** the structural spans this token is inside */
  context: StructuralClass[];
  /** Monaco's token type (e.g. "keyword.python") */
  monacoType: string;
  /** a stdlib function or a well-known method (content/_api.yaml) */
  api: boolean;
};

export type Span = { kind: StructuralClass; start: number; end: number };

/** content/_api.yaml: stdlib modules with their functions, and common methods. */
export type ApiVocab = {
  modules: Record<string, string[]>;
  methods: string[];
};

export const EMPTY_API: ApiVocab = { modules: {}, methods: [] };

export const KEYWORDS = new Set([
  "False",
  "None",
  "True",
  "and",
  "as",
  "assert",
  "async",
  "await",
  "break",
  "class",
  "continue",
  "def",
  "del",
  "elif",
  "else",
  "except",
  "finally",
  "for",
  "from",
  "global",
  "if",
  "import",
  "in",
  "is",
  "lambda",
  "nonlocal",
  "not",
  "or",
  "pass",
  "raise",
  "return",
  "try",
  "while",
  "with",
  "yield",
]);

export const BUILTINS = new Set([
  "abs",
  "all",
  "any",
  "bin",
  "bool",
  "chr",
  "dict",
  "divmod",
  "enumerate",
  "filter",
  "float",
  "frozenset",
  "hash",
  "hex",
  "id",
  "int",
  "isinstance",
  "iter",
  "len",
  "list",
  "map",
  "max",
  "min",
  "next",
  "object",
  "oct",
  "ord",
  "pow",
  "print",
  "range",
  "repr",
  "reversed",
  "round",
  "set",
  "slice",
  "sorted",
  "str",
  "sum",
  "super",
  "tuple",
  "type",
  "zip",
  "input",
  "open",
  "getattr",
  "setattr",
  "hasattr",
  "callable",
  "format",
  "vars",
  "issubclass",
  "bytes",
  "bytearray",
  "complex",
  "memoryview",
  "property",
  "staticmethod",
  "classmethod",
]);

const OPERATORS = [
  "**=",
  "//=",
  ">>=",
  "<<=",
  "...",
  "->",
  ":=",
  "==",
  "!=",
  "<=",
  ">=",
  "//",
  "**",
  "+=",
  "-=",
  "*=",
  "/=",
  "%=",
  "&=",
  "|=",
  "^=",
  "@=",
  "<<",
  ">>",
];
const COMPARISONS = new Set(["==", "!=", "<", ">", "<=", ">="]);
const PUNCTUATION = new Set([",", ":", ".", ";", "->", "..."]);
const OPEN = "([{";
const CLOSE = ")]}";

type Raw = {
  start: number;
  end: number;
  kind: "name" | "number" | "string" | "comment" | "op" | "bracket";
};

const NAME_RE = /[A-Za-z_][A-Za-z0-9_]*/y;
const NUMBER_RE =
  /(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?\d+)?[jJ]?)/y;
const STRING_START = /(?:[rRbBuUfF]{1,2})?(?:'''|"""|'|")/y;

/** Splits Python source into raw tokens (whitespace and newlines skipped). */
export function lexPython(text: string): Raw[] {
  const out: Raw[] = [];
  let i = 0;
  while (i < text.length) {
    const c = text[i]!;
    if (c === " " || c === "\t" || c === "\n" || c === "\r" || c === "\\") {
      i++;
      continue;
    }
    if (c === "#") {
      let j = text.indexOf("\n", i);
      if (j < 0) j = text.length;
      out.push({ start: i, end: j, kind: "comment" });
      i = j;
      continue;
    }
    STRING_START.lastIndex = i;
    const sm = STRING_START.exec(text);
    if (sm) {
      const quote = sm[0].replace(/^[rRbBuUfF]+/, "");
      let j = i + sm[0].length;
      const triple = quote.length === 3;
      while (j < text.length) {
        if (text[j] === "\\") {
          j += 2;
          continue;
        }
        if (text.startsWith(quote, j)) {
          j += quote.length;
          break;
        }
        if (!triple && text[j] === "\n") break;
        j++;
      }
      out.push({ start: i, end: Math.min(j, text.length), kind: "string" });
      i = Math.min(j, text.length);
      continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(text[i + 1] ?? ""))) {
      NUMBER_RE.lastIndex = i;
      const m = NUMBER_RE.exec(text);
      if (m && m[0].length > 0) {
        out.push({ start: i, end: i + m[0].length, kind: "number" });
        i += m[0].length;
        continue;
      }
    }
    NAME_RE.lastIndex = i;
    const nm = NAME_RE.exec(text);
    if (nm) {
      out.push({ start: i, end: i + nm[0].length, kind: "name" });
      i += nm[0].length;
      continue;
    }
    if (OPEN.includes(c) || CLOSE.includes(c)) {
      out.push({ start: i, end: i + 1, kind: "bracket" });
      i++;
      continue;
    }
    const op = OPERATORS.find((o) => text.startsWith(o, i));
    const len = op?.length ?? 1;
    out.push({ start: i, end: i + len, kind: "op" });
    i += len;
  }
  return out;
}

function lineIndex(text: string): (offset: number) => number {
  const starts = [0];
  for (let i = 0; i < text.length; i++)
    if (text[i] === "\n") starts.push(i + 1);
  return (offset) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid]! <= offset) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };
}

const FALLBACK_MONACO: Record<SemanticClass, string> = {
  keyword: "keyword.python",
  "builtin-call": "identifier.python",
  "stdlib-call": "identifier.python",
  "method-call": "identifier.python",
  identifier: "identifier.python",
  parameter: "identifier.python",
  number: "number.python",
  string: "string.python",
  operator: "delimiter.python",
  comparison: "delimiter.python",
  bracket: "delimiter.parenthesis.python",
  punctuation: "delimiter.python",
  comment: "comment.python",
};

export type MonacoTypes = (
  line: number,
) => readonly { offset: number; type: string }[];

/**
 * `classifyTokens(target) → Token[]`: span, Monaco token type and semantic
 * class of every token, plus the structural spans each one is inside.
 */
export function classifyTokens(
  text: string,
  opts: { api?: ApiVocab; monacoTypes?: MonacoTypes } = {},
): Token[] {
  const api = opts.api ?? EMPTY_API;
  const raw = lexPython(text);
  const lineOf = lineIndex(text);
  const stdlibFns = new Set(Object.values(api.modules).flat());
  const methods = new Set(api.methods);
  const t = (k: number) =>
    k >= 0 && k < raw.length ? text.slice(raw[k]!.start, raw[k]!.end) : "";
  // parameters: names inside a def's parentheses, or between lambda and ':'
  const params = new Set<number>();
  for (let k = 0; k < raw.length; k++) {
    if (raw[k]!.kind !== "name") continue;
    const word = t(k);
    if (word === "def" && t(k + 2) === "(") {
      let depth = 0;
      for (let j = k + 2; j < raw.length; j++) {
        const s = t(j);
        if (OPEN.includes(s) && raw[j]!.kind === "bracket") depth++;
        else if (CLOSE.includes(s) && raw[j]!.kind === "bracket") {
          depth--;
          if (depth === 0) break;
        } else if (
          depth === 1 &&
          raw[j]!.kind === "name" &&
          !KEYWORDS.has(s) &&
          ["(", ",", "*", "**"].includes(t(j - 1))
        ) {
          params.add(j);
        }
      }
    } else if (word === "lambda") {
      for (let j = k + 1; j < raw.length && t(j) !== ":"; j++) {
        if (raw[j]!.kind === "name") params.add(j);
      }
    }
  }
  const tokens: Token[] = raw.map((r, k) => {
    const s = text.slice(r.start, r.end);
    let cls: SemanticClass;
    let isApi = false;
    switch (r.kind) {
      case "comment":
        cls = "comment";
        break;
      case "string":
        cls = "string";
        break;
      case "number":
        cls = "number";
        break;
      case "bracket":
        cls = "bracket";
        break;
      case "op":
        cls = COMPARISONS.has(s)
          ? "comparison"
          : PUNCTUATION.has(s)
            ? "punctuation"
            : "operator";
        break;
      case "name": {
        const call = t(k + 1) === "(";
        const dotted = t(k - 1) === ".";
        if (KEYWORDS.has(s)) cls = "keyword";
        else if (params.has(k)) cls = "parameter";
        else if (call && dotted) {
          const owner = t(k - 2);
          if (owner in api.modules) {
            cls = "stdlib-call";
            isApi = true;
          } else {
            cls = "method-call";
            isApi = methods.has(s);
          }
        } else if (call && BUILTINS.has(s)) cls = "builtin-call";
        else if (call && stdlibFns.has(s)) {
          cls = "stdlib-call";
          isApi = true;
        } else if (dotted && t(k - 2) in api.modules) {
          // a stdlib constant or class used without a call (math.inf, …)
          cls = "identifier";
          isApi = stdlibFns.has(s);
        } else cls = "identifier";
        break;
      }
    }
    return {
      start: r.start,
      end: r.end,
      text: s,
      line: lineOf(r.start),
      cls,
      context: [],
      monacoType: FALLBACK_MONACO[cls],
      api: isApi,
    };
  });
  if (opts.monacoTypes) applyMonacoTypes(text, tokens, opts.monacoTypes);
  for (const span of structuralSpans(text, tokens)) {
    for (const tok of tokens) {
      if (tok.start >= span.start && tok.end <= span.end)
        tok.context.push(span.kind);
    }
  }
  return tokens;
}

function applyMonacoTypes(
  text: string,
  tokens: Token[],
  monacoTypes: MonacoTypes,
): void {
  const starts = [0];
  for (let i = 0; i < text.length; i++)
    if (text[i] === "\n") starts.push(i + 1);
  for (const tok of tokens) {
    const col = tok.start - starts[tok.line]!;
    const types = monacoTypes(tok.line);
    let type: string | undefined;
    for (const m of types) {
      if (m.offset <= col) type = m.type;
      else break;
    }
    if (type) tok.monacoType = type;
  }
}

/** The first token of each logical line (a line not inside open brackets). */
function statementStarts(tokens: readonly Token[]): Set<number> {
  const out = new Set<number>();
  let depth = 0;
  let lastLine = -1;
  tokens.forEach((tok, k) => {
    if (depth === 0 && tok.line !== lastLine) out.add(k);
    if (tok.cls === "bracket") depth += OPEN.includes(tok.text) ? 1 : -1;
    depth = Math.max(0, depth);
    lastLine = tok.line;
  });
  return out;
}

/** Offset where the logical line holding token k ends (newline at depth 0). */
function logicalEnd(
  tokens: readonly Token[],
  k: number,
  depth0: number,
): number {
  let depth = depth0;
  let end = tokens[k]!.end;
  for (let j = k; j < tokens.length; j++) {
    const tok = tokens[j]!;
    if (j > k && depth === 0 && tok.line !== tokens[j - 1]!.line) break;
    if (tok.cls === "comment") break;
    if (tok.cls === "bracket") depth += OPEN.includes(tok.text) ? 1 : -1;
    end = tok.end;
  }
  return end;
}

/**
 * The structural pass: `if`/`elif`/`while` conditions (statement level, up
 * to the `:`), `return` expressions, `key=…` arguments and lambda bodies.
 */
export function structuralSpans(
  text: string,
  tokens: readonly Token[],
): Span[] {
  const spans: Span[] = [];
  const starts = statementStarts(tokens);
  for (let k = 0; k < tokens.length; k++) {
    const tok = tokens[k]!;
    if (
      starts.has(k) &&
      tok.cls === "keyword" &&
      (tok.text === "if" || tok.text === "elif" || tok.text === "while")
    ) {
      // up to the ':' at bracket depth 0
      let depth = 0;
      for (let j = k + 1; j < tokens.length; j++) {
        const tj = tokens[j]!;
        if (tj.cls === "bracket") depth += OPEN.includes(tj.text) ? 1 : -1;
        if (depth === 0 && tj.text === ":") {
          if (j > k + 1)
            spans.push({
              kind: "condition",
              start: tokens[k + 1]!.start,
              end: tokens[j - 1]!.end,
            });
          break;
        }
      }
    }
    if (starts.has(k) && tok.cls === "keyword" && tok.text === "return") {
      const next = tokens[k + 1];
      if (next && next.line === tok.line && next.cls !== "comment") {
        spans.push({
          kind: "return-expr",
          start: next.start,
          end: logicalEnd(tokens, k + 1, 0),
        });
      }
    }
    if (
      tok.text === "key" &&
      tokens[k + 1]?.text === "=" &&
      ["(", ","].includes(tokens[k - 1]?.text ?? "")
    ) {
      const end = argumentEnd(tokens, k);
      spans.push({ kind: "key-argument", start: tok.start, end });
    }
    if (tok.cls === "keyword" && tok.text === "lambda") {
      let j = k + 1;
      while (j < tokens.length && tokens[j]!.text !== ":") j++;
      if (j + 1 < tokens.length) {
        const end = argumentEnd(tokens, j + 1);
        if (end > tokens[j + 1]!.start)
          spans.push({ kind: "lambda-body", start: tokens[j + 1]!.start, end });
      }
    }
  }
  return spans;
}

/** End of the argument/expression starting at token k: the next ',' or closer at its depth. */
function argumentEnd(tokens: readonly Token[], k: number): number {
  let depth = 0;
  let end = tokens[k]!.end;
  for (let j = k; j < tokens.length; j++) {
    const tj = tokens[j]!;
    if (j > k && depth === 0 && tj.line !== tokens[j - 1]!.line) break;
    if (tj.cls === "bracket") {
      if (OPEN.includes(tj.text)) depth++;
      else {
        if (depth === 0) break;
        depth--;
      }
    } else if (depth === 0 && tj.text === ",") break;
    end = tj.end;
  }
  return end;
}
