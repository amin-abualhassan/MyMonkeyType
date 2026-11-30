/**
 * Hints for the question track (S2.4), pure: `Ctrl+;` gives a type-specific
 * hint and `Ctrl+'` reveals the answer; either makes the rating Again.
 *
 * - code types: the next token of the standard answer after what you have
 *   (shown in a hint line, never inserted);
 * - choice / pattern: one wrong option removed;
 * - parsons: one line put in its place;
 * - trace / predict: the type of the answer;
 * - complexity: one wrong chip removed from each row.
 */

const TOKEN =
  /[A-Za-z_][A-Za-z0-9_]*|\d[\w.]*|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|\*\*=?|\/\/=?|<<=?|>>=?|[<>=!]=|->|:=|[-+*/%&|^@]=|\S/g;

/** Python-ish tokens (whitespace dropped). */
export function codeTokens(code: string): string[] {
  return code.match(TOKEN) ?? [];
}

/**
 * The next token of `standard` after the tokens you have, or null when your
 * code already holds every token (or has gone another way at the end).
 */
export function nextToken(yours: string, standard: string): string | null {
  const a = codeTokens(yours);
  const b = codeTokens(standard);
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  // a token you're halfway through (`heapq.hea`): finish it
  if (
    i < a.length &&
    i === a.length - 1 &&
    i < b.length &&
    b[i]!.startsWith(a[i]!)
  )
    return b[i]!;
  return i < b.length ? b[i]! : null;
}

/** The type of a Python literal, in words ("an int", "a list"). */
export function literalKind(text: string): string {
  const t = text.trim();
  if (t === "True" || t === "False") return "a bool (True or False)";
  if (t === "None") return "None";
  if (/^[rbuf]*['"]/i.test(t)) return "a str";
  if (t.startsWith("[")) return "a list";
  if (t.startsWith("("))
    return t === "()" || /,\s*\)?$/.test(t) || depthComma(t)
      ? "a tuple"
      : "a value in parentheses";
  if (t === "set()" || t.startsWith("frozenset("))
    return t.startsWith("frozenset") ? "a frozenset" : "a set";
  if (t.startsWith("{"))
    return t === "{}" || hasTopColon(t) ? "a dict" : "a set";
  if (
    /^[-+]?(\d[\d_]*\.\d*|\.\d+|\d[\d_]*(\.\d*)?[eE][-+]?\d+|inf|nan)$/.test(
      t,
    ) ||
    t.includes("float(")
  )
    return "a float";
  if (/^[-+]?\d[\d_]*$/.test(t) || /^[-+]?0[xob][\da-f_]+$/i.test(t))
    return "an int";
  return "a Python value";
}

function topLevel(t: string, ch: string): boolean {
  let depth = 0;
  let quote: string | null = null;
  for (let i = 1; i < t.length - 1; i++) {
    const c = t[i]!;
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"') quote = c;
    else if ("([{".includes(c)) depth++;
    else if (")]}".includes(c)) depth--;
    else if (c === ch && depth === 0) return true;
  }
  return false;
}
const hasTopColon = (t: string) => topLevel(t, ":");
const depthComma = (t: string) => topLevel(t, ",");

/** What a predict / trace hint says. */
export function answerTypeHint(
  answer: string,
  answerKind: "value" | "stdout" | "exception" | null,
): string {
  if (answerKind === "stdout") {
    const n = answer.replace(/\n+$/, "").split("\n").length;
    return `It prints ${n} line${n === 1 ? "" : "s"}.`;
  }
  if (answerKind === "exception") return "It raises an exception: name it.";
  return `The answer is ${literalKind(answer)}.`;
}

/** Choice / pattern: the next wrong option to remove (in the order shown), or null. */
export function optionToRemove(
  options: readonly { correct: boolean }[],
  order: readonly number[],
  removed: ReadonlySet<number>,
): number | null {
  const wrong = order.filter((i) => !options[i]!.correct && !removed.has(i));
  // keep at least one wrong option on screen
  return wrong.length > 1 ? wrong[0]! : null;
}

/**
 * Parsons: one line put in its place. `placed` is your arrangement
 * (canonical line indexes); `standard` the answer's order. Returns the
 * arrangement with the first misplaced line moved where it belongs (and its
 * indent set), or null when everything is already in place.
 */
export function placeOneLine(
  placed: readonly { i: number; indent: number }[],
  standard: readonly { i: number; indent: number }[],
): { i: number; indent: number }[] | null {
  for (let k = 0; k < standard.length; k++) {
    const want = standard[k]!;
    const have = placed[k];
    if (have && have.i === want.i && have.indent === want.indent) continue;
    const rest = placed.filter((p) => p.i !== want.i);
    return [...rest.slice(0, k), { ...want }, ...rest.slice(k)];
  }
  return null;
}
