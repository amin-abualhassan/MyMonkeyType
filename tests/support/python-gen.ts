/**
 * fast-check generators of Python-like snippets and editor helpers, for
 * property tests outside evaluate.property.test.ts (same shapes as there).
 */
import fc from "fast-check";
import type { Cursor } from "../../app/src/engine/evaluate.ts";
import { normalize } from "../../app/src/engine/text.ts";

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

export const snippet = fc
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
export function cursorAtEnd(doc: string): Cursor {
  const lines = doc.split("\n");
  return { line: lines.length - 1, col: lines.at(-1)!.length };
}

/** Closers an editor would have auto-inserted for what is still open in `prefix`. */
export function autoTail(prefix: string): string {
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
