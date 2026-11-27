/**
 * Symbol drills (docs/PLAN_PHASE2.md P2-4.2). Pure and seeded.
 *
 * Items are real fragments from the content (a line, or a bracketed
 * sub-expression of at least 8 characters) chosen to cover the top-K weak
 * characters and bigrams, mixed with code-shaped templates that contain weak
 * symbols. With under 500 characters of history, a general symbol set
 * stands in for the weak list.
 */
import { prng } from "../engine/fade.ts";
import { MIN_TYPED_FOR_ANALYSIS, type WeakSymbols } from "./weak-symbols.ts";

/** Code-shaped drill templates (the bank of P2-4.2). */
export const DRILL_TEMPLATES: readonly string[] = [
  "dp[i - 1][j]",
  "dp[i][j - 1] + 1",
  "dp[i - 1][j - 1]",
  "grid[r][c]",
  "grid[nr][nc] == 1",
  "0 <= nr < rows",
  "!= -1",
  "-> int:",
  "-> list[int]:",
  "-> Optional[ListNode]:",
  "**kwargs",
  "*args",
  "__init__",
  "def __init__(self):",
  "def __lt__(self, other):",
  "[::-1]",
  "nums[l:r + 1]",
  "s[i:j]",
  "{k: v for k, v in d.items()}",
  "[x * x for x in nums if x % 2 == 0]",
  "lambda x: (-x[1], x[0])",
  "key=lambda p: p[0]",
  "heapq.heappush(heap, (d, v))",
  "d, u = heapq.heappop(heap)",
  "q.append((r + 1, c))",
  "seen.add((r, c))",
  "res.append(path[:])",
  "count[ch] = count.get(ch, 0) + 1",
  "mid = (lo + hi) // 2",
  "lo, hi = 0, len(nums) - 1",
  "while l < r and s[l] != s[r]:",
  "if not root:",
  "return max(left, right) + 1",
  "x & (x - 1)",
  "mask |= 1 << i",
  "(mask >> i) & 1",
  "a ^= b",
  "n % 10",
  "f'{name}: {value}'",
  "'#'.join(parts)",
  "self.parent[x] = self.find(self.parent[x])",
  "for i, (a, b) in enumerate(pairs):",
  "@cache",
  "float('-inf')",
  "res = [[0] * n for _ in range(m)]",
];

/** Used while there is too little history to know your weak symbols. */
export const GENERAL_SYMBOLS: readonly string[] = [
  "(",
  ")",
  "[",
  "]",
  "{",
  "}",
  ":",
  "=",
  "_",
  ",",
  ".",
  "'",
  "<",
  ">",
  "-",
  "+",
  "*",
  "/",
  "%",
  "!",
];

export type DrillItem = { text: string; source: string };

export type DrillPlan = {
  items: DrillItem[];
  /** the symbols drilled */
  symbols: string[];
  /** set when the general symbol set stands in (not enough history) */
  note: string | null;
};

export type DrillOptions = {
  count: number;
  /** share of real fragments (0..1), default 0.7 */
  realShare: number;
  /** how many weak symbols to cover, default 8 */
  k: number;
  seed: number;
};

const balanced = (s: string) => {
  const stack: string[] = [];
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  let quote: string | null = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"') quote = c;
    else if ("([{".includes(c)) stack.push(c);
    else if (c in pairs && stack.pop() !== pairs[c]) return false;
  }
  return stack.length === 0 && quote === null;
};

/** Real fragments from the content: trimmed lines and bracketed groups, 8..60 characters. */
export function fragments(
  snippets: readonly { id: string; target: string }[],
): DrillItem[] {
  const out: DrillItem[] = [];
  const seen = new Set<string>();
  const push = (text: string, source: string) => {
    const t = text.trim();
    if (t.length < 8 || t.length > 60 || seen.has(t) || !balanced(t)) return;
    if (t.startsWith("#")) return;
    seen.add(t);
    out.push({ text: t, source });
  };
  for (const s of snippets) {
    for (const line of s.target.split("\n")) {
      push(line, s.id);
      // bracketed sub-expressions on the line
      const stack: number[] = [];
      for (let i = 0; i < line.length; i++) {
        const c = line[i]!;
        if ("([{".includes(c)) stack.push(i);
        else if (")]}".includes(c) && stack.length > 0) {
          const start = stack.pop()!;
          // the call or name in front of the bracket belongs to it
          let from = start;
          while (from > 0 && /[A-Za-z0-9_.]/.test(line[from - 1]!)) from--;
          push(line.slice(from, i + 1), s.id);
        }
      }
    }
  }
  return out;
}

const covers = (text: string, sym: string) => text.includes(sym);

/**
 * The drill: top-K weak symbols (chars and bigrams by rate), real fragments
 * covering all K first, then the rest by how many weak symbols they hold;
 * templates holding a weak symbol; mixed by `realShare`, seeded order.
 */
export function planDrill(
  weak: WeakSymbols,
  snippets: readonly { id: string; target: string }[],
  opts: DrillOptions,
): DrillPlan {
  const rand = prng(opts.seed);
  const general = weak.typedChars < MIN_TYPED_FOR_ANALYSIS;
  const ranked = general
    ? [...GENERAL_SYMBOLS]
    : [...weak.chars, ...weak.bigrams]
        .filter((w) => w.errors > 0 && w.symbol.trim() !== "")
        .sort((a, b) => b.rate - a.rate)
        .map((w) => w.symbol);
  const symbols = (ranked.length > 0 ? ranked : [...GENERAL_SYMBOLS]).slice(
    0,
    Math.max(1, opts.k),
  );
  const nReal = Math.round(opts.count * opts.realShare);
  const nTemplate = opts.count - nReal;

  // real fragments: greedy set cover of the symbols, then by weak density
  const pool = fragments(snippets).filter((f) =>
    symbols.some((s) => covers(f.text, s)),
  );
  const real: DrillItem[] = [];
  const left = new Set(symbols);
  const score = (f: DrillItem) =>
    symbols.reduce((n, s) => n + (covers(f.text, s) ? 1 : 0), 0) /
    Math.sqrt(f.text.length);
  while (real.length < nReal && pool.length > 0) {
    let bestIdx = -1;
    let bestGain = -1;
    let bestScore = -1;
    for (let i = 0; i < pool.length; i++) {
      const f = pool[i]!;
      const gain = [...left].filter((s) => covers(f.text, s)).length;
      const sc = score(f) + rand() * 0.01;
      if (gain > bestGain || (gain === bestGain && sc > bestScore)) {
        bestIdx = i;
        bestGain = gain;
        bestScore = sc;
      }
    }
    const f = pool.splice(bestIdx, 1)[0]!;
    real.push(f);
    for (const s of symbols) if (covers(f.text, s)) left.delete(s);
  }
  // templates holding a weak symbol (all of them if none does)
  const fitting = DRILL_TEMPLATES.filter((t) =>
    symbols.some((s) => covers(t, s)),
  );
  const bank = fitting.length > 0 ? fitting : [...DRILL_TEMPLATES];
  const templates: DrillItem[] = [];
  for (let i = 0; i < nTemplate + (nReal - real.length); i++) {
    templates.push({
      text: bank[Math.floor(rand() * bank.length)]!,
      source: "template",
    });
  }
  const items = [...real, ...templates];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return {
    items,
    symbols,
    note: general
      ? `not enough history yet (under ${MIN_TYPED_FOR_ANALYSIS} characters typed): a general symbol set`
      : null,
  };
}
