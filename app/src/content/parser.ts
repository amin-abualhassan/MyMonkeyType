/**
 * Snippet file parser (docs/CONTENT_FORMAT.md). Pure apart from hashing; used
 * by the content plugin and the tests. tools/validate_snippets.py implements
 * the same rules and a test compares both outputs on every file, so any rule
 * change here must be mirrored there.
 */
import { createHash } from "node:crypto";
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import {
  DIFFICULTIES,
  KINDS,
  type ContentProblem,
  type Snippet,
  type SnippetMeta,
  type Vocab,
} from "./types.ts";

/** Header keys whose value is free text, folded across continuation lines. */
export const TEXT_KEYS = new Set(["title", "prompt", "notes"]);

const HEADER_KEY = /^([A-Za-z_][A-Za-z0-9_-]*):(?: (.*)|)$/;
const MARKER =
  /^\s*# @(type-start|type-end|prefill-start|prefill-end|tests|item)(?: +(\S.*?))?\s*$/;
const MARKER_LIKE = /^\s*#\s*@[A-Za-z]/;
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)*$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const termList = z.array(z.string());
const complexity = z.strictObject({
  time: z.string().min(1),
  space: z.string().min(1),
});
const leetcode = z.strictObject({
  id: z.number().int().positive(),
  slug: z.string().regex(SLUG),
});

const itemSchema = z.strictObject({
  id: z.string().regex(SLUG),
  title: z.string().min(1),
  difficulty: z.enum(DIFFICULTIES).optional(),
  topics: termList.min(1).optional(),
  patterns: termList.optional(),
  structures: termList.optional(),
  sources: termList.optional(),
  tags: termList.optional(),
  leetcode: leetcode.optional(),
  complexity: complexity.optional(),
  prompt: z.string().min(1).optional(),
  notes: z.string().min(1).optional(),
  related: z.array(z.string().regex(ID)).optional(),
  blanks: z.array(z.string().min(1)).min(1).optional(),
});

const headerSchema = z.strictObject({
  id: z.string().regex(ID),
  title: z.string().min(1),
  kind: z.enum(KINDS),
  topics: termList.min(1),
  patterns: termList.optional(),
  structures: termList.optional(),
  difficulty: z.enum(DIFFICULTIES),
  sources: termList.optional(),
  tags: termList.optional(),
  leetcode: leetcode.optional(),
  complexity: complexity.optional(),
  prompt: z.string().min(1).optional(),
  notes: z.string().min(1).optional(),
  variant_of: z.string().regex(ID).optional(),
  related: z.array(z.string().regex(ID)).optional(),
  items: z.array(itemSchema).min(1).optional(),
  blanks: z.array(z.string().min(1)).min(1).optional(),
});

type Header = z.infer<typeof headerSchema>;
type Item = z.infer<typeof itemSchema>;

type Entry = { key: string; line: number; first: string; cont: string[] };
type Marker = { name: string; arg: string | null; index: number };

export type ParseResult = { units: Snippet[]; errors: ContentProblem[] };

/** Code-point length, so counts match Python's len(). */
function cpLength(s: string): number {
  let n = 0;
  for (const _ of s) n++;
  return n;
}

function indentOf(line: string): number {
  return line.length - line.trimStart().length;
}

/** Region lines [from, to): tabs expanded, trailing space and blank edges trimmed. */
function region(lines: string[], from: number, to: number) {
  const out = lines
    .slice(from, to)
    .map((l) => l.replaceAll("\t", "    ").trimEnd());
  let start = from;
  while (out.length > 0 && out[0] === "") {
    out.shift();
    start++;
  }
  while (out.length > 0 && out[out.length - 1] === "") out.pop();
  return { lines: out, start };
}

function dedent(groups: string[][]): string[][] {
  const indents = groups
    .flat()
    .filter((l) => l !== "")
    .map(indentOf);
  const min = indents.length ? Math.min(...indents) : 0;
  return groups.map((g) => g.map((l) => (l === "" ? "" : l.slice(min))));
}

/** A trailing `# @blank` marks a typed line as an authored cloze blank (P2-3). */
export const BLANK_MARK = "  # @blank";
const BLANK_MARK_RE = /\s+# @blank$/;
const WORD = /[A-Za-z0-9_]/;

/** Brackets and quotes balanced (quote-aware), so a blank never leaves a pair half typed. */
export function balanced(s: string): boolean {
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
    else if (c === "(" || c === "[" || c === "{") stack.push(c);
    else if (c in pairs) {
      if (stack.pop() !== pairs[c]) return false;
    }
  }
  return stack.length === 0 && quote === null;
}

/** Start offsets where `needle` occurs in `text` without splitting a word. */
export function wholeOccurrences(text: string, needle: string): number[] {
  const out: number[] = [];
  if (!needle) return out;
  const wordStart = WORD.test(needle[0]!);
  const wordEnd = WORD.test(needle[needle.length - 1]!);
  for (let at = text.indexOf(needle); at >= 0; at = text.indexOf(needle, at + 1)) {
    const end = at + needle.length;
    if (wordStart && at > 0 && WORD.test(text[at - 1]!)) continue;
    if (wordEnd && end < text.length && WORD.test(text[end]!)) continue;
    out.push(at);
  }
  return out;
}

export function hashSnippet(prefill: string, target: string): string {
  return createHash("sha256")
    .update(`${prefill}\u0000${target}`, "utf8")
    .digest("hex");
}

/** Derived counts for a target text (§3.2). */
export function measure(target: string) {
  const lines = target.split("\n");
  const chars = cpLength(target);
  const indent = lines.reduce((n, l) => n + indentOf(l), 0);
  return { typedLines: lines.length, chars, effectiveChars: chars - indent };
}

export function parseSnippetFile(
  rawText: string,
  file: string,
  vocab: Vocab,
): ParseResult {
  const errors: ContentProblem[] = [];
  const err = (line: number, message: string) =>
    errors.push({ file, line, message });
  const fail = (line: number, message: string): ParseResult => {
    err(line, message);
    return { units: [], errors };
  };

  const lines = rawText.replace(/\r\n?/g, "\n").split("\n");
  if (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();

  // ---- header ----
  if ((lines[0] ?? "").trimEnd() !== "# ---") {
    return fail(1, "file must start with a '# ---' header line");
  }
  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i]!.trimEnd() === "# ---") {
      end = i;
      break;
    }
  }
  if (end < 0) return fail(1, "header is not closed by a '# ---' line");

  const entries: Entry[] = [];
  for (let i = 1; i < end; i++) {
    const raw = lines[i]!.trimEnd();
    let content: string;
    if (raw === "#") content = "";
    else if (raw.startsWith("# ")) content = raw.slice(2);
    else {
      err(i + 1, "header lines must start with '# '");
      continue;
    }
    const m = HEADER_KEY.exec(content);
    if (m) {
      const key = m[1]!;
      if (entries.some((e) => e.key === key)) {
        err(i + 1, `duplicate header key '${key}'`);
        continue;
      }
      entries.push({ key, line: i + 1, first: (m[2] ?? "").trim(), cont: [] });
    } else if (content === "" || content.startsWith(" ")) {
      const current = entries[entries.length - 1];
      if (current) current.cont.push(content);
      else err(i + 1, "continuation line before any header key");
    } else {
      err(i + 1, `unexpected header line: ${content}`);
    }
  }

  const values: Record<string, unknown> = {};
  const lineOf = new Map<string, number>();
  for (const e of entries) {
    lineOf.set(e.key, e.line);
    if (TEXT_KEYS.has(e.key)) {
      const text = [e.first, ...e.cont.map((c) => c.trim())]
        .filter((p) => p !== "")
        .join(" ");
      if (text.length >= 2 && text.startsWith('"') && text.endsWith('"')) {
        try {
          values[e.key] = JSON.parse(text) as unknown;
        } catch {
          err(e.line, `invalid quoted text for '${e.key}'`);
        }
      } else {
        values[e.key] = text;
      }
      continue;
    }
    const yamlText = `${e.key}:${e.first ? ` ${e.first}` : ""}\n${e.cont.join("\n")}`;
    try {
      const doc = parseYaml(yamlText, { version: "1.1" }) as Record<
        string,
        unknown
      > | null;
      values[e.key] = doc?.[e.key] ?? null;
    } catch (ex) {
      err(e.line, `invalid YAML for '${e.key}': ${(ex as Error).message}`);
    }
  }
  if (errors.length) return { units: [], errors };

  const parsed = headerSchema.safeParse(values);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      if (issue.code === "unrecognized_keys" && issue.path.length === 0) {
        for (const k of issue.keys) {
          err(lineOf.get(k) ?? 1, `unknown header key '${k}'`);
        }
        continue;
      }
      const key = String(issue.path[0] ?? "");
      const where = issue.path.join(".") || "header";
      err(lineOf.get(key) ?? 1, `${where}: ${issue.message}`);
    }
    return { units: [], errors };
  }
  const header: Header = parsed.data;

  // ---- vocabulary and category ----
  const checkTerms = (
    key: string,
    terms: string[] | undefined,
    allowed: string[],
  ) => {
    for (const t of terms ?? []) {
      if (!allowed.includes(t)) {
        err(lineOf.get(key) ?? 1, `unknown ${key} term '${t}' (content/_vocab.yaml)`);
      }
    }
  };
  const checkAllTerms = (meta: Header | Item, key: string) => {
    checkTerms(key, meta.topics, vocab.topics);
    checkTerms(key, meta.patterns, vocab.patterns);
    checkTerms(key, meta.structures, vocab.structures);
    checkTerms(key, meta.sources, vocab.sources);
  };
  // file-level terms report on their own key line
  checkTerms("topics", header.topics, vocab.topics);
  checkTerms("patterns", header.patterns, vocab.patterns);
  checkTerms("structures", header.structures, vocab.structures);
  checkTerms("sources", header.sources, vocab.sources);
  for (const item of header.items ?? []) checkAllTerms(item, "items");

  const parts = file.split("/");
  const category = parts.length >= 2 ? parts[0]! : "";
  if (!category) err(1, "snippet files must live in a category folder");
  else if (!(category in vocab.categories)) {
    err(1, `unknown category folder '${category}'`);
  } else if (vocab.categories[category] !== header.kind) {
    err(
      lineOf.get("kind") ?? 1,
      `kind must be '${vocab.categories[category]}' in ${category}/`,
    );
  }
  if (header.kind === "problem") {
    if (header.prompt === undefined) err(1, "problems need a 'prompt'");
    if (header.leetcode === undefined) err(1, "problems need 'leetcode'");
  }

  // ---- markers ----
  const markers: Marker[] = [];
  let testsIndex = -1;
  for (let i = end + 1; i < lines.length; i++) {
    const line = lines[i]!;
    const m = MARKER.exec(line);
    if (m) {
      markers.push({ name: m[1]!, arg: m[2] ?? null, index: i });
      if (m[1] === "tests") {
        testsIndex = i;
        break;
      }
    } else if (MARKER_LIKE.test(line)) {
      err(i + 1, `malformed marker: ${line.trim()}`);
    }
  }
  if (testsIndex < 0) err(1, "missing '# @tests' marker");

  const single = new Map<string, Marker>();
  for (const mk of markers) {
    if (mk.name === "item") {
      if (mk.arg === null) err(mk.index + 1, "'# @item' needs an item id");
      continue;
    }
    if (mk.arg !== null) err(mk.index + 1, `'# @${mk.name}' takes no argument`);
    if (single.has(mk.name)) err(mk.index + 1, `duplicate '# @${mk.name}'`);
    else single.set(mk.name, mk);
  }
  const itemMarkers = markers.filter((mk) => mk.name === "item");
  const typeStart = single.get("type-start");
  const typeEnd = single.get("type-end");
  const preStart = single.get("prefill-start");
  const preEnd = single.get("prefill-end");

  if (header.items && itemMarkers.length === 0) {
    err(lineOf.get("items") ?? 1, "'items' listed but no '# @item' markers");
  }
  if (!header.items && itemMarkers.length > 0) {
    err(itemMarkers[0]!.index + 1, "'# @item' markers need an 'items' header");
  }
  if (header.items && itemMarkers.length > 0) {
    const want = header.items.map((it) => it.id);
    const got = itemMarkers.map((mk) => mk.arg ?? "");
    if (want.length !== got.length) {
      err(
        lineOf.get("items") ?? 1,
        `'items' lists ${want.length} items but the file has ${got.length} '# @item' markers`,
      );
    } else {
      want.forEach((id, k) => {
        if (got[k] !== id) {
          err(
            itemMarkers[k]!.index + 1,
            `'# @item ${got[k]}' does not match items[${k}] '${id}'`,
          );
        }
      });
    }
    for (const mk of [typeStart, typeEnd, preStart, preEnd]) {
      if (mk) err(mk.index + 1, "files with '# @item' can't use type/prefill markers");
    }
  }
  if (Boolean(typeStart) !== Boolean(typeEnd)) {
    err((typeStart ?? typeEnd)!.index + 1, "'# @type-start' and '# @type-end' come as a pair");
  } else if (typeStart && typeEnd && typeStart.index > typeEnd.index) {
    err(typeEnd.index + 1, "'# @type-end' comes before '# @type-start'");
  }
  if (Boolean(preStart) !== Boolean(preEnd)) {
    err((preStart ?? preEnd)!.index + 1, "'# @prefill-start' and '# @prefill-end' come as a pair");
  } else if (preStart && preEnd) {
    if (!typeStart) err(preStart.index + 1, "a prefill needs a '# @type-start' region");
    if (preStart.index > preEnd.index) {
      err(preEnd.index + 1, "'# @prefill-end' comes before '# @prefill-start'");
    } else if (typeStart && preEnd.index + 1 !== typeStart.index) {
      err(preEnd.index + 1, "'# @prefill-end' must be directly followed by '# @type-start'");
    }
  }
  if (errors.length) return { units: [], errors };

  // ---- regions -> units ----
  const baseMeta = (h: Header | Item, fallback: SnippetMeta | null): SnippetMeta => ({
    title: h.title ?? fallback?.title ?? "",
    kind: fallback?.kind ?? (h as Header).kind,
    topics: h.topics ?? fallback?.topics ?? [],
    patterns: h.patterns ?? fallback?.patterns ?? [],
    structures: h.structures ?? fallback?.structures ?? [],
    difficulty: h.difficulty ?? fallback?.difficulty ?? "easy",
    sources: h.sources ?? fallback?.sources ?? [],
    tags: h.tags ?? fallback?.tags ?? [],
    leetcode: h.leetcode ?? fallback?.leetcode ?? null,
    complexity: h.complexity ?? fallback?.complexity ?? null,
    prompt: h.prompt ?? fallback?.prompt ?? null,
    notes: h.notes ?? fallback?.notes ?? null,
    variantOf: fallback ? fallback.variantOf : ((h as Header).variant_of ?? null),
    related: h.related ?? fallback?.related ?? [],
  });
  const fileMeta = baseMeta(header, null);
  const folder = parts.slice(0, -1).join("/");

  const makeUnit = (
    meta: SnippetMeta,
    id: string,
    itemId: string | null,
    prefillLines: string[],
    typed: { lines: string[]; start: number },
    blankList: { list: string[]; line: number } | null,
  ): Snippet | null => {
    if (typed.lines.length === 0) {
      err(typed.start + 1, `typed region of '${id}' is empty`);
      return null;
    }
    for (const l of prefillLines) {
      if (BLANK_MARK_RE.test(l)) err(1, "'# @blank' only marks typed lines, not the prefill");
    }
    // authored blank lines (P2-3): the marker is never part of the target
    const blankLines: number[] = [];
    const typedLines = typed.lines.map((l, i) => {
      if (!BLANK_MARK_RE.test(l)) return l;
      const code = l.replace(BLANK_MARK_RE, "");
      blankLines.push(i);
      if (!balanced(code.trim())) {
        err(typed.start + i + 1, "an authored blank line needs balanced brackets and quotes");
      }
      return code;
    });
    const [pre, tgt] = dedent([prefillLines, typedLines]) as [string[], string[]];
    const prefill = pre.join("\n");
    const target = tgt.join("\n");
    const blanks = (blankList?.list ?? []).filter((b) => wholeOccurrences(target, b).length > 0);
    return {
      ...meta,
      blanks,
      blankLines,
      id,
      fileId: header.id,
      itemId,
      category,
      path: folder,
      file,
      prefill,
      target,
      ...measure(target),
      hasPrefill: prefill !== "",
      hash: hashSnippet(prefill, target),
      startLine: typed.start + 1,
    };
  };

  const fileBlanks = header.blanks
    ? { list: header.blanks, line: lineOf.get("blanks") ?? 1 }
    : null;
  const units: Snippet[] = [];
  if (header.items) {
    const bounds = [...itemMarkers.map((mk) => mk.index), testsIndex];
    header.items.forEach((item, k) => {
      const typed = region(lines, bounds[k]! + 1, bounds[k + 1]!);
      const [ded] = dedent([typed.lines]) as [string[]];
      const unit = makeUnit(
        baseMeta(item, fileMeta),
        `${header.id}.${item.id}`,
        item.id,
        [],
        { lines: ded, start: typed.start },
        item.blanks
          ? { list: item.blanks, line: lineOf.get("items") ?? 1 }
          : header.blanks
            ? { list: header.blanks, line: lineOf.get("blanks") ?? 1 }
            : null,
      );
      if (unit) units.push(unit);
    });
  } else if (typeStart && typeEnd) {
    const typed = region(lines, typeStart.index + 1, typeEnd.index);
    const prefill =
      preStart && preEnd ? region(lines, preStart.index + 1, preEnd.index).lines : [];
    const unit = makeUnit(fileMeta, header.id, null, prefill, typed, fileBlanks);
    if (unit) units.push(unit);
  } else {
    const unit = makeUnit(
      fileMeta,
      header.id,
      null,
      [],
      region(lines, end + 1, testsIndex),
      fileBlanks,
    );
    if (unit) units.push(unit);
  }
  // every authored blank must occur (as whole tokens) and be balanced
  const checkBlanks = (list: string[] | undefined, line: number, targets: string[]) => {
    for (const b of list ?? []) {
      if (!balanced(b)) err(line, `blank '${b}' needs balanced brackets and quotes`);
      else if (!targets.some((t) => wholeOccurrences(t, b).length > 0)) {
        err(line, `blank '${b}' does not occur in the typed code`);
      }
    }
  };
  if (header.items) {
    header.items.forEach((item) => {
      const t = units.find((u) => u.itemId === item.id)?.target;
      checkBlanks(item.blanks, lineOf.get("items") ?? 1, t === undefined ? [] : [t]);
    });
    if (!header.items.every((it) => it.blanks)) {
      checkBlanks(
        header.blanks,
        lineOf.get("blanks") ?? 1,
        units.filter((u) => !header.items!.find((it) => it.id === u.itemId)?.blanks).map((u) => u.target),
      );
    }
  } else {
    checkBlanks(header.blanks, lineOf.get("blanks") ?? 1, units.map((u) => u.target));
  }
  return errors.length ? { units: [], errors } : { units, errors };
}
