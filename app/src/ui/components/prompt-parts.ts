/**
 * Splits a prompt into paragraphs and fenced code blocks, and paragraphs
 * into text and `inline code` spans (D2.2). Pure.
 */

export type PromptSpan = { text: string; code: boolean };
export type PromptPart =
  { kind: "text"; spans: PromptSpan[] } | { kind: "code"; text: string };

const FENCE = /^[ \t]*```/;

function dedent(lines: string[]): string {
  const indents = lines
    .filter((l) => l.trim() !== "")
    .map((l) => l.length - l.trimStart().length);
  const min = indents.length ? Math.min(...indents) : 0;
  return lines.map((l) => l.slice(min)).join("\n");
}

/** Text with `backtick` spans; an unpaired backtick stays text. */
export function inlineSpans(text: string): PromptSpan[] {
  const out: PromptSpan[] = [];
  let at = 0;
  for (let i = text.indexOf("`"); i >= 0; i = text.indexOf("`", at)) {
    const end = text.indexOf("`", i + 1);
    if (end < 0) break;
    if (i > at) out.push({ text: text.slice(at, i), code: false });
    if (end > i + 1) out.push({ text: text.slice(i + 1, end), code: true });
    at = end + 1;
  }
  if (at < text.length) out.push({ text: text.slice(at), code: false });
  return out;
}

export function promptParts(prompt: string): PromptPart[] {
  const out: PromptPart[] = [];
  const lines = prompt.replace(/\r\n?/g, "\n").split("\n");
  let para: string[] = [];
  const flush = () => {
    const text = para.join(" ").trim();
    if (text) out.push({ kind: "text", spans: inlineSpans(text) });
    para = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (FENCE.test(line)) {
      const end = lines.findIndex((l, j) => j > i && FENCE.test(l));
      if (end < 0) {
        para.push(line);
        continue;
      }
      flush();
      out.push({ kind: "code", text: dedent(lines.slice(i + 1, end)) });
      i = end;
    } else if (line.trim() === "") flush();
    else para.push(line.trim());
  }
  flush();
  return out;
}
