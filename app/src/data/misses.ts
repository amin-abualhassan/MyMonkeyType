/**
 * "My misses" (Phase 2.5, D5): things you had to look up, kept in
 * `content/_inbox/misses.md` so Claude Code can turn them into questions
 * (`/process-misses`). Pure: parse and edit the file's text.
 *
 * One entry per line:
 *   - [ ] 2026-11-29T11:30:00.000Z | lc.two-sum | dict value with a default
 *   - [x] 2026-11-29T11:30:00.000Z | lc.two-sum | dict value … → drill.my-misses.get-default
 * The timestamp is the entry's id; `-` means no context.
 */

/** Under the content folder (the server resolves it). */
export const MISSES_FILE = "_inbox/misses.md";

export type MissEntry = {
  /** ISO time it was noted; unique, the id */
  id: string;
  /** the unit you were on, or "" */
  context: string;
  text: string;
  /** turned into drills (by /process-misses) */
  processed: boolean;
  /** the drill ids made from it */
  drills: string[];
};

export const MISSES_HEADER = `# My misses

Things you had to look up while practising. Add one with "Note a miss" in the
app (command palette, the results screen or the Today panel); tell Claude
Code \`/process-misses\` to turn each unprocessed entry into questions in
\`content/questions/my-misses/\`.

<!-- one entry per line: "- [ ] <time> | <context> | <text>"; processed
entries are ticked and end with " → <question ids>". -->
`;

const LINE =
  /^- \[( |x)\] (\S+) \| (\S*) \| (.*?)(?: → ([a-z0-9][a-z0-9.-]*(?:, [a-z0-9][a-z0-9.-]*)*))?\s*$/;

/** One line of text: newlines become spaces, surrounding space trimmed. */
export function cleanText(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

export function parseMisses(text: string): MissEntry[] {
  const out: MissEntry[] = [];
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    const m = LINE.exec(line);
    if (!m) continue;
    out.push({
      id: m[2]!,
      context: m[3] === "-" ? "" : m[3]!,
      text: m[4]!,
      processed: m[1] === "x",
      drills: m[5] ? m[5].split(", ") : [],
    });
  }
  return out;
}

export function formatMiss(e: MissEntry): string {
  const drills = e.drills.length ? ` → ${e.drills.join(", ")}` : "";
  return `- [${e.processed ? "x" : " "}] ${e.id} | ${e.context || "-"} | ${cleanText(e.text)}${drills}`;
}

/** A new, unprocessed entry noted at `now` (ids stay unique within `existing`). */
export function newMiss(
  text: string,
  context: string,
  now: number,
  existing: readonly MissEntry[] = [],
): MissEntry {
  let t = now;
  const taken = new Set(existing.map((e) => e.id));
  while (taken.has(new Date(t).toISOString())) t++;
  return {
    id: new Date(t).toISOString(),
    context: /^\S*$/.test(context) ? context : "",
    text: cleanText(text),
    processed: false,
    drills: [],
  };
}

/** The file with one entry appended (the header written first if missing). */
export function appendMiss(text: string, e: MissEntry): string {
  const base = text.trim() === "" ? MISSES_HEADER : text;
  const sep = base.endsWith("\n") ? "" : "\n";
  return `${base}${sep}${formatMiss(e)}\n`;
}

/** The file without the entry `id` (every other line kept as it was). */
export function removeMiss(text: string, id: string): string {
  return text
    .split("\n")
    .filter((line) => {
      const m = LINE.exec(line);
      return !m || m[2] !== id;
    })
    .join("\n");
}
