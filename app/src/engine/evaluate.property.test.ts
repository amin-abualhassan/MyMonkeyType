import path from "node:path";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildIndex } from "../content/indexer.ts";
import { evaluate, type Cursor } from "./evaluate.ts";
import { normalize } from "./text.ts";

// ---- generated Python-like snippets ------------------------------------
const ident = fc.constantFrom(
  "a",
  "b",
  "x",
  "res",
  "node",
  "count",
  "seen",
  "heap",
  "q",
);
const num = fc.integer({ min: 0, max: 99 }).map(String);
const strBody = (quote: string) =>
  fc
    .array(
      fc.constantFrom(
        ..."ab c()[]{}:,#'\"".split("").filter((c) => c !== quote),
      ),
      {
        maxLength: 6,
      },
    )
    .map((cs) => cs.join(""));
const str = fc.oneof(
  strBody('"').map((s) => `"${s}"`),
  strBody("'").map((s) => `'${s}'`),
);

const { expr } = fc.letrec<{ expr: string }>((tie) => ({
  expr: fc.oneof(
    { depthSize: "small", withCrossShrink: true },
    ident,
    num,
    str,
    fc
      .tuple(ident, fc.array(tie("expr"), { maxLength: 3 }))
      .map(([f, args]) => `${f}(${args.join(", ")})`),
    fc.array(tie("expr"), { maxLength: 3 }).map((xs) => `[${xs.join(", ")}]`),
    fc.tuple(str, tie("expr")).map(([k, v]) => `{${k}: ${v}}`),
    fc.tuple(ident, tie("expr")).map(([a, i]) => `${a}[${i}]`),
    fc
      .tuple(
        tie("expr"),
        fc.constantFrom("+", "-", "*", "//", "==", "<="),
        tie("expr"),
      )
      .map(([a, op, b]) => `${a} ${op} ${b}`),
  ),
}));

const pad = (level: number) => "    ".repeat(level);

function stmt(level: number): fc.Arbitrary<string[]> {
  const p = pad(level);
  return fc.oneof(
    fc.tuple(ident, expr).map(([n, e]) => [`${p}${n} = ${e}`]),
    expr.map((e) => [`${p}${e}`]),
    expr.map((e) => [`${p}return ${e}`]),
    fc.constant<string[]>([`${p}pass`]),
    // a call wrapped over several lines (closers on their own line)
    fc
      .tuple(ident, ident, fc.array(expr, { minLength: 1, maxLength: 3 }))
      .map(([n, f, args]) => [
        `${p}${n} = ${f}(`,
        ...args.map((a) => `${pad(level + 1)}${a},`),
        `${p})`,
      ]),
  );
}

function block(level: number, depth: number): fc.Arbitrary<string[]> {
  const p = pad(level);
  const body =
    depth <= 0
      ? fc.array(stmt(level + 1), { minLength: 1, maxLength: 3 })
      : fc.array(fc.oneof(stmt(level + 1), block(level + 1, depth - 1)), {
          minLength: 1,
          maxLength: 3,
        });
  const flat = body.map((parts) => parts.flat());
  return fc.oneof(
    fc.tuple(expr, flat).map(([c, b]) => [`${p}if ${c}:`, ...b]),
    fc
      .tuple(expr, flat, flat)
      .map(([c, b, e]) => [`${p}if ${c}:`, ...b, `${p}else:`, ...e]),
    fc
      .tuple(ident, expr, flat)
      .map(([v, it, b]) => [`${p}for ${v} in ${it}:`, ...b]),
    fc.tuple(expr, flat).map(([c, b]) => [`${p}while ${c}:`, ...b]),
    fc
      .tuple(
        flat,
        fc.constantFrom(
          "except ValueError:",
          "except (KeyError, IndexError) as e:",
          "finally:",
        ),
        flat,
      )
      .map(([b, h, e]) => [`${p}try:`, ...b, `${p}${h}`, ...e]),
    fc
      .tuple(ident, fc.array(ident, { maxLength: 3 }), flat)
      .map(([f, ps, b]) => [`${p}def ${f}(${ps.join(", ")}):`, ...b]),
  );
}

const snippet = fc
  .array(fc.tuple(fc.oneof(stmt(0), block(0, 2)), fc.boolean()), {
    minLength: 1,
    maxLength: 5,
  })
  .map((items) =>
    normalize(
      items
        .flatMap(([lines, blank]) => (blank ? [...lines, ""] : lines))
        .join("\n"),
    ),
  )
  .filter((s) => s.length > 0);

// ---- helpers -------------------------------------------------------------
function cursorAtEnd(doc: string): Cursor {
  const lines = doc.split("\n");
  return { line: lines.length - 1, col: lines.at(-1)!.length };
}

/** Closers an editor would have auto-inserted for what is still open in `prefix`. */
function autoTail(prefix: string): string {
  const stack: string[] = [];
  let quote: string | null = null;
  for (const ch of prefix) {
    if (quote) {
      if (ch === quote) {
        quote = null;
        stack.pop();
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      stack.push(ch);
    } else if ("([{".includes(ch))
      stack.push({ "(": ")", "[": "]", "{": "}" }[ch]!);
    else if (")]}".includes(ch)) stack.pop();
  }
  return stack.reverse().join("");
}

function checkPrefixes(target: string) {
  let completions = 0;
  for (let k = 0; k <= target.length; k++) {
    const prefix = target.slice(0, k);
    const r = evaluate(prefix, cursorAtEnd(prefix), target);
    if (k === target.length) expect(r.status, "full text").toBe("complete");
    else
      expect(
        r.status,
        `prefix ${k}: ${JSON.stringify(prefix.slice(-20))}`,
      ).toBe("on-track");
    if (r.status === "complete") completions++;
    // the same prefix with the editor's pending auto-closed characters after the cursor
    const tail = autoTail(prefix);
    if (k < target.length && tail) {
      const withTail = evaluate(prefix + tail, cursorAtEnd(prefix), target);
      expect(withTail.status, `prefix ${k} + ${tail}`).toBe("on-track");
    }
  }
  expect(completions).toBe(1);
}

function checkWrongChar(target: string, k: number, c: string) {
  const doc = target.slice(0, k) + c;
  const r = evaluate(doc, cursorAtEnd(doc), target);
  expect(
    r.status,
    `wrong '${c}' at ${k} (expected ${JSON.stringify(target[k])})`,
  ).toBe("off-track");
}

const wrongChar = fc.constantFrom(..."abcxyz019()[]{}:=+-*/,.'\"#@!".split(""));

// ---- properties ------------------------------------------------------------
describe("evaluate: properties on generated snippets", () => {
  it("(a)+(c) every correct prefix is on track; the full text completes exactly once", () => {
    fc.assert(
      fc.property(snippet, (t) => checkPrefixes(t)),
      { numRuns: 150 },
    );
  });

  it("(b) any single wrong non-whitespace character is off track", () => {
    fc.assert(
      fc.property(
        snippet.chain((t) =>
          fc.tuple(
            fc.constant(t),
            fc.integer({ min: 0, max: t.length }),
            wrongChar,
          ),
        ),
        ([t, k, c]) => {
          fc.pre(t[k] !== c);
          checkWrongChar(t, k, c);
        },
      ),
      { numRuns: 1000 },
    );
  });
});

describe("evaluate: properties on every content file", () => {
  const repoRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../../..",
  );
  const { snippets } = buildIndex(path.join(repoRoot, "content"));

  it("has content to check", () => {
    expect(snippets.length).toBeGreaterThan(0);
  });

  it.each(snippets.map((s) => [s.id, s.target] as const))(
    "%s",
    (_id, target) => {
      checkPrefixes(target);
      for (let k = 0; k <= target.length; k++) {
        checkWrongChar(target, k, target[k] === "x" ? "y" : "x");
        checkWrongChar(target, k, target[k] === ")" ? "]" : ")");
      }
    },
  );
});
